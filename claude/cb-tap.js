class VoiceTap extends AudioWorkletProcessor{
 process(inputs){
  const audio=inputs[0]?.[0]
  if(audio)this.port.postMessage(audio)
  return true
 }
}
registerProcessor('duo-voice',VoiceTap)
