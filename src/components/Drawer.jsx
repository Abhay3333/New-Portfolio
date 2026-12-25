import { profile, projects, skills, experience } from '../data/portfolio.js'
import Telegraph from './Telegraph'

function Links({project}){
  return <div className="dossier-links">
    <a className="gold-button" href={project.live} target="_blank" rel="noreferrer">Live project <span aria-hidden="true">↗</span></a>
    <a className="outline-button" href={profile.github} target="_blank" rel="noreferrer">GitHub profile <span aria-hidden="true">↗</span></a>
  </div>
}
function Tags({items}){return <div className="tags">{items.map(item=><span key={item}>{item}</span>)}</div>}
function Bounties({selected,onProject,onBack}){
  if(selected)return <>
    <button type="button" className="back-link" onClick={onBack}>← All bounties</button>
    <div className="project-heading">
      <span className="drawer-kicker">WANTED • PROJECT DOSSIER</span>
      <h2>{selected.name}</h2><p>{selected.category}</p>
    </div>
    <p className="drawer-intro">{selected.description}</p>
    <h3>Field notes</h3>
    <ul className="field-notes">{selected.highlights.map(detail=><li key={detail}>{detail}</li>)}</ul>
    <h3>Technology stack</h3><Tags items={selected.stack}/>
    <Links project={selected}/>
  </>
  return <>
    <p className="drawer-intro">Choose a wanted poster in the 3D clearing or inspect its dossier here.</p>
    <div className="bounty-list">{projects.map((project,index)=><button key={project.id} className="bounty-card" onClick={()=>onProject(project.id)}>
      <span className="bounty-mark" aria-hidden="true">{index===0?'⌁':'$'}</span>
      <span><strong>{project.name}</strong><small>{project.category}</small><span>{project.tagline}</span></span>
      <span className="bounty-arrow" aria-hidden="true">↗</span>
    </button>)}</div>
  </>
}
function Arsenal(){
  return <>
    <p className="drawer-intro">Tools of the trade and professional experience, drawn from my resume.</p>
    <div className="skill-groups">{skills.map(group=><section key={group.name}><h3>{group.name}</h3><Tags items={group.items}/></section>)}</div>
    <h3>Experience</h3>
    <div className="timeline">{experience.map(job=><article key={job.company+job.period}>
      <span className="timeline-date">{job.period}</span><h4>{job.role}</h4><p className="company">{job.company} · {job.location}</p>
      <ul className="field-notes">{job.details.map(detail=><li key={detail}>{detail}</li>)}</ul>
    </article>)}</div>
    <h3>Education</h3><p>{profile.education}</p>
    <h3>Certifications</h3><p>{profile.certifications}</p>
    <h3>Awards</h3><p>{profile.awards}</p>
  </>
}
export default function Drawer({tab,open,selectedId,onClose,onProject,onBack}){
  if(!open||tab==='overview'||tab==='resume')return null
  const selected=projects.find(project=>project.id===selectedId)
  const title=tab==='bounties'?(selected?'Project Dossier':'Bounty Board'):tab==='arsenal'?'The Arsenal':'Telegraph'
  return <aside className="drawer" aria-label={title}>
    <div className="drawer-top"><div><span>FRONTIER PORTFOLIO</span><h2>{title}</h2></div>
      <button type="button" aria-label="Close drawer" onClick={onClose} className="close-button">×</button>
    </div>
    <div key={tab+selectedId} className="drawer-scroll">
      {tab==='bounties'?<Bounties selected={selected} onProject={onProject} onBack={onBack}/>:tab==='arsenal'?<Arsenal/>:<Telegraph/>}
    </div>
  </aside>
}
