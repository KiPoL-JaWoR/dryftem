// Run from the game root. The test pauses the loop to compare identical camera poses.
const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('node:assert/strict')
;(async () => {
  for (const cpu of [false, true]) {
    const browser = await chromium.launch({
      executablePath: process.env.CHROME || undefined,
      args: [cpu ? '--disable-webgl' : '--enable-unsafe-swiftshader'],
    })
    try {
      const errors = []
      const page = await browser.newPage({ viewport: { width: 864, height: 486 } })
      page.on('pageerror', (e) => {
        errors.push(e.message)
        console.error(e.stack.slice(0, 420))
      })
      page.on('console', (m) => {
        if (
          m.type() === 'error' &&
          !(
            cpu &&
            /creating WebGL context|WebGL context could not be created. Reason:  disabled by enterprise policy or commandline switch/.test(
              m.text(),
            )
          )
        ) {
          errors.push(m.text())
          console.error(m.text().slice(-800))
        }
      })
      await page.route('http://127.0.0.1:8144/**', (r) => {
        const path = new URL(r.request().url()).pathname.slice(1) || 'index.html'
        if (path !== 'game.js') return r.fulfill({ path })
        const src = fs
          .readFileSync(path, 'utf8')
          .replaceAll('requestAnimationFrame(loop)', 'void 0')
          .replace('antialias:true', 'preserveDrawingBuffer:true,antialias:true')
        return r.fulfill({
          contentType: 'text/javascript',
          body:
            src +
            `
  window.test={render,loop,selectCar,selectRoute,renderer,scene,graphics,winterFX,sky,carState,camera,unit,get mode(){return mode},get speed(){return v}}
  `,
        })
      })
      await page.goto('http://127.0.0.1:8144/')
      assert.equal(await page.evaluate(() => !!window.test), true)
      const click = (sel) => page.evaluate((sel) => document.querySelector(sel).click(), sel)
      const shot = (name) => page.screenshot({ path: name + '.jpg', quality: 88 })
      await click('#junior')
      assert.equal(await page.evaluate(() => !!test.renderer.cpu), cpu)
      if (!cpu) {
        for (const [i, name] of ['LOW', 'MEDIUM', 'HIGH', 'ULTRA', 'EXTREME', 'HIGH'].entries()) {
          await click('[data-profile="' + name + '"]')
          const result = await page.evaluate((i) => {
            const { render, selectCar, sky, renderer: r, winterFX: w, scene, graphics, carState } = test
            selectCar(i)
            sky.value = ['default', 'sunset', 'day', 'night', 'rain', 'fog'][i]
            carState.roll[0] = 1.2
            carState.wheelAngles[0] = 0.23
            render()
            const car = scene.children.find((c) => c.userData.update && c.visible && c.name !== 'police')
            const wheels = car.children.filter((c) => c.children[0]?.name === 'hub')
            if (
              wheels.length !== 4 ||
              wheels[0].rotation.y !== -0.23 ||
              wheels[0].children[0].rotation.x !== -1.2
            )
              throw Error('wheel pivots')
            const { shadow, mirror, frame } = w.postFx,
              gl = r.getContext()
            gl.finish()
            return [
              car.name,
              graphics.state.profile,
              frame.width,
              shadow.width,
              mirror.width,
              !!scene.environment,
              gl.getError(),
            ]
          }, i)
          console.log(result.join(' '))
          const jpg = await page.evaluate((i) => {
            const { renderer: r, winterFX: w, scene, camera } = test
            const car = scene.children.find((c) => c.userData.update && c.visible && c.name !== 'police')
            const offset = car.position
              .clone()
              .set(3.55, 1.58, i === 2 ? -4.05 : 4.05)
              .applyQuaternion(car.quaternion)
            camera.position.copy(car.position).add(offset)
            camera.lookAt(car.position.x, 0.73, car.position.z)
            camera.fov = 39
            camera.updateProjectionMatrix()
            w.postFx.render(scene, camera, car, false, { visible: false }, { visible: false }, false, false)
            camera.fov = 68
            camera.updateProjectionMatrix()
            return r.domElement.toDataURL('image/jpeg', 0.9).split(',')[1]
          }, i)
          fs.writeFileSync('vehicle-' + i + '.jpg', Buffer.from(jpg, 'base64'))
          assert.deepEqual(result.slice(1), [
            name,
            [605, 778, 864, 864, 864, 864][i],
            [1, 512, 1024, 2048, 4096, 1024][i],
            [1, 1, 1, 648, 864, 1][i],
            !!i,
            0,
          ])
        }
        await page.evaluate(() => {
          test.unit.reset()
          test.unit.update(0.15, 0, 0, 6)
          test.unit.mirror(0, 0)
          test.render()
          test.unit.reset()
        })
        await page.evaluate(() => {
          test.selectRoute('sudety')
          test.sky.value = 'default'
          test.render()
        })
        await page.evaluate(() => test.renderer.getContext().finish())
        await page.evaluate(() => {
          test.selectRoute('original')
          test.sky.value = 'day'
          test.selectCar(4)
          test.render()
        })
        for (const i of [3, 5, 6, 10, 12, 13])
          await page.evaluate((i) => document.querySelectorAll('#options input')[i].click(), i)
        await page.evaluate(() => test.render())
        await page.reload()
        await click('#junior')
        assert.deepEqual(
          await page.evaluate(() => [3, 5, 6, 10, 12, 13].map((i) => test.graphics.fx[i])),
          [0, 0, 1, 0, 0, 0],
        )
        await page.setViewportSize({ width: 390, height: 844 })
        await click('#optionsBtn')
        assert.ok(
          await page.evaluate(() =>
            Array.from(document.querySelectorAll('#profiles button')).every(
              (b) => b.getBoundingClientRect().right <= 390 && b.scrollWidth <= b.clientWidth,
            ),
          ),
        )
        await page.evaluate(() => document.querySelector('#settings').close())
        await page.setViewportSize({ width: 864, height: 486 })
        await click('[data-profile="HIGH"]')
      } else
        await page.evaluate(() => {
          for (let i = 0; i < 6; i++) {
            test.selectCar(i)
            test.render()
          }
        })
      await page.evaluate(() => {
        test.selectCar(4)
        const intro = document.querySelector('#introOn')
        if (intro.checked) intro.click()
      })
      await click('#go')
      await click('#original')
      await click('#lotStart')
      await click('#launch')
      await page.keyboard.down('w')
      await page.evaluate(() => {
        const t = performance.now()
        for (let i = 0; i < 4; i++) test.loop(t + i * 150)
      })
      console.log({ cpu, ...(await page.evaluate(() => ({ mode: test.mode, v: test.speed }))) })
      assert.ok(await page.evaluate(() => test.mode === 1 && test.speed > 0))
      if (!cpu) {
        for (const name of ['HIGH', 'LOW', 'ULTRA']) {
          await click('[data-profile="' + name + '"]')
          await page.evaluate(() => {
            test.render()
            test.renderer.getContext().finish()
          })
          await shot('phase23-' + name)
        }
      }
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  }
})().catch((e) => {
  console.error(String(e).slice(0, 500))
  process.exitCode = 1
})
