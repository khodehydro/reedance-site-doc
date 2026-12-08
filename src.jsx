import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import { Search, Bell, ChevronDown, ChevronRight, Home, Heart, Compass, UserRound, Hexagon, Settings, LogOut, Play, Pause, SkipBack, SkipForward, Volume2, Repeat2, RotateCcw, Menu, X } from 'lucide-react';
import '@fontsource/estedad/arabic-400.css';
import '@fontsource/estedad/arabic-500.css';
import '@fontsource/estedad/arabic-600.css';
import '@fontsource/estedad/arabic-700.css';
import '@fontsource/estedad/arabic-800.css';
import './style.css';

const asset='/assets/';
const artists=[
 {name:'Rosalia',listeners:'3.7M',img:'rosalia-portrait-singer-1.jpg'},
 {name:'Kendrick Lamar',listeners:'2.3M',img:'kendrick-lamar-portrait-musician-1.jpg'},
 {name:'Travis Scott',listeners:'1.7M',img:'travis-scott-portrait-singer-1.webp'},
 {name:'Billie Eilish',listeners:'4.5M',img:'billie-eilish-portrait-singer-1.jpg'},
 {name:'Beyonce',listeners:'8.4M',img:'beyonce-portrait-singer-cowboy-hat-1.png'},
 {name:'Taylor Swift',listeners:'6.2M',img:'taylor-swift-portrait-singer-1.jpg'},
];
const albums=[
 {title:'Starboy',artist:'The Weeknd',img:'the-weeknd-starboy-album-cover-1.png'},
 {title:'Fame',artist:'Ariana Grande',img:'ariana-grande-eternal-sunshine-album-cov-1.png'},
 {title:'To Pimp a Butterfly',artist:'Kendrick Lamar',img:'kendrick-lamar-to-pimp-a-butterfly-album-1.jpg'},
 {title:'Cowboy Carter',artist:'Beyonce',img:'beyonce-cowboy-carter-album-cover-1.jpg'},
];
function App(){
 const [playing,setPlaying]=useState(true),[liked,setLiked]=useState(true),[active,setActive]=useState('Home'),[query,setQuery]=useState(''),[track,setTrack]=useState({title:'Born To Die',artist:'Lana Del Rey',img:'lana-del-rey-born-to-die-portrait-album--1.jpg'}),[progress,setProgress]=useState(72),[volume,setVolume]=useState(62),[notice,setNotice]=useState(''),[repeat,setRepeat]=useState(false);
 const nav=[['Home',Home],['Favorites',Heart],['Explore',Compass],['Profile',UserRound],['Library',Hexagon]];
 const filteredAlbums=albums.filter(a=>(a.title+' '+a.artist).toLowerCase().includes(query.toLowerCase()));
 const filteredArtists=artists.filter(a=>a.name.toLowerCase().includes(query.toLowerCase()));
 const choose=(a)=>{setTrack(a);setPlaying(true);setProgress(0)};
 const notify=(s)=>{setNotice(s);setTimeout(()=>setNotice(''),2500)};
 return <div className="page"><main className="app"><aside className="sidebar"><div className="brand"><div className="brandmark"><i/><i/><i/><i/><i/><i/><i/></div><span>Lunio</span></div><nav>{nav.map(([name,Icon])=><button key={name} className={'navbtn '+(active===name?'selected':'')} aria-label={name} title={name} onClick={()=>{setActive(name); if(name!=='Home') notify(name+' selected')}}><Icon size={20} fill="currentColor" strokeWidth={2.3}/></button>)}</nav><div className="navbottom"><button className="navbtn" aria-label="Settings" onClick={()=>notify('Settings selected')}><Settings size={20} fill="currentColor"/></button><button className="navbtn" aria-label="Log out" onClick={()=>notify('See you next time!')}><LogOut size={20} fill="currentColor"/></button></div></aside>
 <section className="content"><header><h1>Hello, <span>Alex!</span></h1><div className="header-actions"><label className="search"><Search size={22}/><input placeholder="Search music..." value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={15}/></button>}</label><button className="round notification" aria-label="Notifications" onClick={()=>notify('You’re all caught up!')}><Bell size={19} fill="currentColor"/><b/></button><button className="profile" onClick={()=>notify('Hello, Alex!')}><img src={asset+'kendrick-lamar-portrait-musician-1.jpg'}/><ChevronDown size={17}/></button></div></header>
 <div className="top"><section className="hero"><div className="hero-copy"><div className="badge">🔥 New Release</div><h2>Turn Up the Volume<br/>with Gaga</h2><p>Step into her world of bold<br/>sound and fearless style.</p><button className="play-hero" onClick={()=>{setTrack({title:'New Release',artist:'Lady Gaga',img:'../hero.png'});setPlaying(!playing)}}>{playing&&track.artist==='Lady Gaga'?<Pause size={16} fill="currentColor"/>:<Play size={16} fill="currentColor"/>} Play</button></div></section>
 <section className="artists"><div className="section-head"><h3>Your Top Artists</h3><button onClick={()=>notify('Your top artists')}>See More <ChevronRight size={16}/></button></div><div className="artist-grid">{filteredArtists.map(a=><button className="artist" key={a.name} onClick={()=>notify('Now exploring '+a.name)}><img src={asset+a.img}/><span><strong>{a.name}</strong><small>{a.listeners} Listeners</small></span><ChevronRight size={16}/></button>)}</div></section></div>
 <section className="highlights"><div className="section-head"><h3>Listening Highlights</h3><button onClick={()=>notify('Your listening highlights')}>See More <ChevronRight size={16}/></button></div><div className="album-grid">{filteredAlbums.map(a=><button className="album" key={a.title} onClick={()=>choose(a)}><div className="cover"><img src={asset+a.img}/><span className="cover-play"><Play size={20} fill="currentColor"/></span></div><strong>{a.title}</strong><small>{a.artist}</small></button>)}</div>{query&&!filteredAlbums.length&&!filteredArtists.length&&<p className="empty">No music found for “{query}”.</p>}</section>
 <div className="player"><div className="now"><img src={asset+track.img}/><div><strong>{track.title}</strong><small>{track.artist}</small></div></div><div className="transport"><button aria-label="Previous track" onClick={()=>{let i=albums.findIndex(a=>a.title===track.title);choose(albums[(i+albums.length-1)%albums.length])}}><SkipBack size={20} fill="currentColor"/></button><button aria-label={playing?'Pause':'Play'} onClick={()=>setPlaying(!playing)}>{playing?<Pause size={22} fill="currentColor"/>:<Play size={22} fill="currentColor"/>}</button><button aria-label="Next track" onClick={()=>{let i=albums.findIndex(a=>a.title===track.title);choose(albums[(i+1)%albums.length])}}><SkipForward size={20} fill="currentColor"/></button></div><div className="timeline"><span>{Math.floor(progress*192/100/60)}:{String(Math.floor(progress*192/100%60)).padStart(2,'0')}</span><input aria-label="Track progress" type="range" min="0" max="100" value={progress} onChange={e=>setProgress(+e.target.value)} style={{'--value':progress+'%'}}/><span>3:12</span></div><div className="volume"><Volume2 size={20} fill="currentColor"/><input aria-label="Volume" type="range" value={volume} onChange={e=>setVolume(+e.target.value)} style={{'--value':volume+'%'}}/></div><div className="player-actions"><button aria-label="Favorite" className={liked?'red':''} onClick={()=>setLiked(!liked)}><Heart size={21} fill={liked?'currentColor':'none'}/></button><button aria-label="Repeat" className={repeat?'red':''} onClick={()=>setRepeat(!repeat)}><Repeat2 size={20}/></button><button aria-label="Restart track" onClick={()=>setProgress(0)}><RotateCcw size={20}/></button></div></div>
 </section>{notice&&<div className="toast">{notice}</div>}</main></div>
}
createRoot(document.getElementById('root')).render(<App/>);
