import { Volume2, VolumeX } from 'lucide-react'
import { useMuted, toggleAudio } from '../utils/foley'

export default function SoundSwitch({compact=false}){
  const muted=useMuted()
  const Icon=muted?VolumeX:Volume2
  return <button type="button" className={compact?'fx-key deck-key':'fx-switch'}
    aria-label="Sound effects" aria-pressed={!muted} title={muted?'Enable sound effects':'Mute sound effects'}
    onClick={toggleAudio}>
    <Icon size={17}/>{!compact && <span>FX {muted?'OFF':'ON'}</span>}
  </button>
}
