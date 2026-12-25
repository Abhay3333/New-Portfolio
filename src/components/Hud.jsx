import { profile } from '../data/portfolio.js'

const tabs=[['overview','Overview'],['bounties','Bounties'],['arsenal','Arsenal'],['resume','Resume'],['telegraph','Telegraph']]
export default function Hud({game,ready,failed,muted,tab,onTab,onAssist,onMute,drawerOpen}){
  const active=game.phase==='flight'||game.phase==='reload'
  const showMessage=tab==='resume'&&Boolean(game.message)&&(active||game.phase==='won')
  return <>
    <header className={'identity '+(tab==='overview'&&!drawerOpen?'identity-expanded':'')}>
      <div className="identity-rule"><span/> FRONTIER PORTFOLIO <span/></div>
      <h1>Abhay<br/>Upadhaya<span className="name-period">.</span></h1>
      <p>{profile.role}</p>
      {tab==='overview'&&!drawerOpen&&<div className="hero-detail"><p>{profile.bio}</p><div className="hero-links"><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a><a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a></div></div>}
    </header>
    <button type="button" className="sound-button" aria-label={muted?'Unmute sound':'Mute sound'} onClick={onMute}>
      <span className={'sound-dot '+(muted?'off':'')}/>{muted?'Sound off':'Sound on'}
    </button>
    {showMessage&&<div className={'game-message '+(game.phase==='won'?'success':'')} role="status" aria-live="polite">
      <div className="message-star">✦</div><p>{game.message}</p>
      {active&&game.misses>0&&<small>{game.misses} {game.misses===1?'miss':'misses'}{game.assist?' · Deadeye active':''}</small>}
    </div>}
    <footer className="hud hud-navigation">
      {tab==='resume'&&<div className="game-controls">
        {game.misses>=2&&active?<button type="button" className="assist-button" aria-pressed={game.assist} onClick={onAssist}>✧ Deadeye Assist {game.assist?'On':'Off'}</button>
          :<span>{active?'Aim and shoot the parchment':game.phase==='won'?'Resume claimed · select Resume to replay':'Shoot the resume to claim it'}</span>}
        {(failed||game.phase==='won')&&<a href={import.meta.env.BASE_URL+'resume.pdf'} download="Abhay_Upadhaya_Software_Engineer-Resume.pdf">Download PDF</a>}
      </div>}
      <nav className="hud-main" aria-label="Portfolio sections">
        {tabs.map(([id,label])=><button key={id} type="button" className={'hud-tab '+(tab===id?'selected':'')} aria-current={tab===id?'page':undefined} title={id==='resume'?'Play the shoot-the-resume game':label} disabled={id==='resume'&&(!ready&&!failed||active)} onClick={()=>onTab(id)}>
          {label}
        </button>)}
      </nav>
      {tab==='overview'&&<div className="hud-secondary"><span>Explore the bounties · Move to aim</span>{failed&&<a href={import.meta.env.BASE_URL+'resume.pdf'} download="Abhay_Upadhaya_Software_Engineer-Resume.pdf">Download resume</a>}</div>}
    </footer>
  </>
}
