import {useEffect,useRef} from 'react'

const origin='https://www.youtube-nocookie.com'
const digits=n=>String(n).padStart(2,'0')

// Display a 25 fps counter from the embedded player's playback position.
export default function DeckCounter({loaded}){
  const output=useRef(null)
  const position=useRef(0)
  function player(){
    return output.current?.closest('.deck-body').querySelector('iframe')?.contentWindow
  }
  useEffect(()=>{
    if(!loaded)return
    const target=player()
    if(!target)return
    function listen(){
      target.postMessage(JSON.stringify({event:'listening',id:'master'}),origin)
    }
    function receive(e){
      if(e.origin!==origin || e.source!==target)return
      let message
      try {message=JSON.parse(e.data)} catch {return}
      const t=message?.info?.currentTime
      if(!Number.isFinite(t))return
      clearInterval(timer)
      position.current=t
      const frames=Math.floor(t*25)
      output.current.textContent=[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60,frames%25].map(digits).join(':')
    }
    const timer=setInterval(listen,500)
    window.addEventListener('message',receive)
    return ()=>{clearInterval(timer);window.removeEventListener('message',receive)}
  },[loaded])
  function jog(seconds){
    const t=Math.max(0,position.current+seconds)
    position.current=t
    player()?.postMessage(JSON.stringify({event:'command',func:'seekTo',args:[t,true]}),origin)
  }
  return <>
    <div className="deck-counter" ref={output} aria-label="Playback timecode">00:00:00:00</div>
    <div className="deck-jog" title="Jog five seconds">
      <button disabled={!loaded} aria-label="Back five seconds" onClick={()=>jog(-5)}>−</button>
      <button disabled={!loaded} aria-label="Forward five seconds" onClick={()=>jog(5)}>+</button>
    </div>
  </>
}
