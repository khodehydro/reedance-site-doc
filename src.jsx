import React, {useState, useEffect, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/estedad/400.css';
import '@fontsource/estedad/500.css';
import '@fontsource/estedad/600.css';
import '@fontsource/estedad/700.css';
import '@fontsource/estedad/800.css';
import './style.css';

const asset='/assets/';
// Icons converted from the Android project's bundled UIcons vector drawables.
function AppIcon({name, size=20}){return <span aria-hidden="true" className="app-icon" style={{width:size,height:size,maskImage:`url(/icons/${name}.svg)`,WebkitMaskImage:`url(/icons/${name}.svg)`}}/>}

const artists=[
 {name:'Rosalia',language:'Spanish',listeners:'3.7M',img:'rosalia-portrait-singer-1.jpg'},
 {name:'Kendrick Lamar',language:'English',listeners:'2.3M',img:'kendrick-lamar-portrait-musician-1.jpg'},
 {name:'Travis Scott',language:'English',listeners:'1.7M',img:'travis-scott-portrait-singer-1.webp'},
 {name:'Billie Eilish',language:'English',listeners:'4.5M',img:'billie-eilish-portrait-singer-1.jpg'},
 {name:'Beyonce',language:'English',listeners:'8.4M',img:'beyonce-portrait-singer-cowboy-hat-1.png'},
 {name:'Taylor Swift',language:'English',listeners:'6.2M',img:'taylor-swift-portrait-singer-1.jpg'},
];
const albums=[
 {language:'English',title:'Starboy',artist:'The Weeknd',img:'the-weeknd-starboy-album-cover-1.png'},
 {language:'English',title:'Eternal Sunshine',artist:'Ariana Grande',img:'ariana-grande-eternal-sunshine-album-cov-1.png'},
 {language:'English',title:'To Pimp a Butterfly',artist:'Kendrick Lamar',img:'kendrick-lamar-to-pimp-a-butterfly-album-1.jpg'},
 {language:'English',title:'Cowboy Carter',artist:'Beyonce',img:'beyonce-cowboy-carter-album-cover-1.jpg'},
 {language:'Spanish',title:'MOTOMAMI',artist:'ROSALÍA',img:'rosalia-motomami-album-cover-1.jpg'},
 {language:'English',title:'Future Nostalgia',artist:'Dua Lipa',img:'dua-lipa-future-nostalgia-album-cover-1.jpg'},
 {language:'Turkish',title:'Şımarık',artist:'Tarkan',img:'tarkan-simarik-album-cover-1.jpg'},
 {language:'Spanish',title:'Un Verano Sin Ti',artist:'Bad Bunny',img:'bad-bunny-un-verano-sin-ti-album-cover-1.jpg'},
 {language:'Russian',title:'YAMAKASI',artist:'Miyagi & Andy Panda',img:'miyagi-andy-panda-yamakasi-album-cover-1.jpg'},
 {language:'German',title:'Mutter',artist:'Rammstein',img:'rammstein-mutter-album-cover-1.jpg'},
 {language:'English',title:'Born To Die',artist:'Lana Del Rey',img:'lana-del-rey-born-to-die-portrait-album--1.jpg'},
 {language:'English',title:'HIT ME HARD AND SOFT',artist:'Billie Eilish',img:'billie-eilish-hit-me-hard-and-soft-album-1.jpg'},
 {language:'English',title:'1989 (Taylor’s Version)',artist:'Taylor Swift',img:'taylor-swift-1989-taylors-version-album--1.jpg'},
 {language:'English',title:'SOS',artist:'SZA',img:'sza-sos-album-cover-1.jpg'},
 {language:'English',title:'Harry’s House',artist:'Harry Styles',img:'harry-styles-harrys-house-album-cover-1.jpg'},
 {language:'English',title:'After Hours',artist:'The Weeknd',img:'the-weeknd-after-hours-album-cover-1.jpg'},
];
const tracks=[
 {title:'Starboy',album:'Starboy'}, {title:'Die For You',album:'Starboy',premium:true},
 {title:'we can’t be friends',album:'Eternal Sunshine',premium:true}, {title:'yes, and?',album:'Eternal Sunshine'},
 {title:'Alright',album:'To Pimp a Butterfly'}, {title:'King Kunta',album:'To Pimp a Butterfly'},
 {title:'TEXAS HOLD ’EM',album:'Cowboy Carter'}, {title:'JOLENE',album:'Cowboy Carter'},
 {title:'Levitating',album:'Future Nostalgia'}, {title:'Don’t Start Now',album:'Future Nostalgia'},
 {title:'Born To Die',album:'Born To Die'}, {title:'Video Games',album:'Born To Die'},
 {title:'BIRDS OF A FEATHER',album:'HIT ME HARD AND SOFT',premium:true}, {title:'CHIHIRO',album:'HIT ME HARD AND SOFT'},
 {title:'Blank Space',album:'1989 (Taylor’s Version)',premium:true}, {title:'Style',album:'1989 (Taylor’s Version)'},
 {title:'Kill Bill',album:'SOS'}, {title:'As It Was',album:'Harry’s House'}, {title:'Blinding Lights',album:'After Hours'},
 {title:'SAOKO',album:'MOTOMAMI',premium:true}, {title:'DESPECHÁ',album:'MOTOMAMI'},
 {title:'Me Porto Bonito',album:'Un Verano Sin Ti'}, {title:'Tití Me Preguntó',album:'Un Verano Sin Ti'},
 {title:'Şımarık',album:'Şımarık'}, {title:'Minor',album:'YAMAKASI',premium:true}, {title:'Mutter',album:'Mutter'},
].map(song=>{const album=albums.find(item=>item.title===song.album);return {...song,artist:album.artist,language:album.language,img:album.img}});
const languages=[['English','us'],['Turkish','tr'],['Spanish','es'],['Russian','ru'],['German','de'],['Korean','kr']];
const banners=[
 {badge:'🔥 New Release',title:<>Turn Up the Volume<br/>with Gaga</>,description:<>Step into her world of bold<br/>sound and fearless style.</>,image:'/hero.png',track:{title:'New Release',artist:'Lady Gaga',img:'../hero.png'},action:'Play'},
 {badge:'✦ Artist Spotlight',title:<>Find your rhythm<br/>with ROSALÍA</>,description:<>A world of sound, style<br/>and unforgettable energy.</>,image:asset+'rosalia-portrait-singer-1.jpg',track:tracks.find(t=>t.title==='SAOKO'),action:'Play'},
 {badge:'✦ Discover on Reedance',title:<>Your next favorite<br/>is waiting.</>,description:<>Explore fresh sounds and<br/>find something new to love.</>,image:asset+'dua-lipa-future-nostalgia-album-cover-1.jpg',track:tracks.find(t=>t.title==='Levitating'),action:'Explore'},
];
function App(){
 const [playing,setPlaying]=useState(true),[liked,setLiked]=useState(true),[active,setActive]=useState('Home'),[query,setQuery]=useState(''),[track,setTrack]=useState({title:'Born To Die',artist:'Lana Del Rey',img:'lana-del-rey-born-to-die-portrait-album--1.jpg'}),[progress,setProgress]=useState(72),[volume,setVolume]=useState(62),[notice,setNotice]=useState(''),[repeat,setRepeat]=useState(false);
 const [language,setLanguage]=useState('English'),[slide,setSlide]=useState(0),[languageOpen,setLanguageOpen]=useState(false),[premiumOpen,setPremiumOpen]=useState(false);
 const languageMenuRef=useRef(null);
 useEffect(()=>{if(!languageOpen)return;const closeOutside=event=>{if(!languageMenuRef.current?.contains(event.target))setLanguageOpen(false)};const closeOnEscape=event=>{if(event.key==='Escape'){setLanguageOpen(false);languageMenuRef.current?.querySelector('.language-trigger')?.focus()}};document.addEventListener('pointerdown',closeOutside);document.addEventListener('keydown',closeOnEscape);return ()=>{document.removeEventListener('pointerdown',closeOutside);document.removeEventListener('keydown',closeOnEscape)}},[languageOpen]);
 useEffect(()=>{if(!premiumOpen)return;const onKey=event=>{if(event.key==='Escape')setPremiumOpen(false)};document.addEventListener('keydown',onKey);return ()=>document.removeEventListener('keydown',onKey)},[premiumOpen]);
 const selectedFlag=languages.find(([name])=>name===language)?.[1];
 useEffect(()=>{const timer=setInterval(()=>setSlide(current=>(current+1)%banners.length),6000);return ()=>clearInterval(timer)},[]);
 const banner=banners[slide];
 const nav=[['Home','home'],['Favorites','heart'],['Explore','explore'],['Profile','user'],['Library','library']];
 const filteredAlbums=albums.filter(a=>a.title!=='Şımarık'&&a.language===language&&(a.title+' '+a.artist).toLowerCase().includes(query.toLowerCase()));
 const filteredTracks=tracks.filter(a=>a.language===language&&(a.title+' '+a.artist+' '+a.album).toLowerCase().includes(query.toLowerCase()));
 const filteredArtists=artists.filter(a=>a.language===language&&a.name.toLowerCase().includes(query.toLowerCase()));
 const choose=(a)=>{if(a.premium){setPremiumOpen(true);return}setTrack(a);setPlaying(true);setProgress(0)};
 const notify=(s)=>{setNotice(s);setTimeout(()=>setNotice(''),2500)};
 return <div className="page"><main className="app"><aside className="sidebar"><div className="brand"><img src="/reedance-logo.png" alt=""/><span>reedance</span></div><nav>{nav.map(([name,icon])=><button key={name} className={'navbtn '+(active===name?'selected':'')} aria-label={name} title={name} onClick={()=>{setActive(name); if(name!=='Home') notify(name+' selected')}}><AppIcon name={active===name&&['home','heart','explore','library'].includes(icon)?icon+'_filled':icon} size={17}/></button>)}</nav><div className="navbottom"><button className="navbtn notification" aria-label="Notifications" title="Notifications" onClick={()=>notify('You’re all caught up!')}><AppIcon name="bell_filled" size={17}/><b/></button><button className="navbtn" aria-label="Settings" onClick={()=>notify('Settings selected')}><AppIcon name="settings" size={17}/></button><button className="navbtn" aria-label="Log out" onClick={()=>notify('See you next time!')}><AppIcon name="sign-out-alt" size={18}/></button></div></aside>
 <section className="content"><header><h1>Hello, <span>Alex!</span></h1><div className="header-actions"><div className="language-picker" ref={languageMenuRef}><button className="language-trigger" type="button" aria-label={'Music language: '+language} aria-expanded={languageOpen} aria-controls="language-menu" onClick={()=>setLanguageOpen(open=>!open)}>{selectedFlag?<img className="flag-circle" src={'/flags/'+selectedFlag+'.svg'} alt=""/>:<span className="flag-circle flag-globe"><AppIcon name="globe" size={17}/></span>}<AppIcon name="angle-small-down" size={15}/></button>{languageOpen&&<div id="language-menu" className="language-menu"><div className="language-menu-title">Music language</div>{languages.map(([name,code])=><button key={name} className={'language-option '+(language===name?'selected-language':'')} disabled={name==='Korean'} onClick={()=>{setLanguage(name);setLanguageOpen(false)}}><img className="flag-circle" src={'/flags/'+code+'.svg'} alt=""/><span>{name}</span>{name==='Korean'?<small>Coming soon</small>:language===name&&<AppIcon name="check" size={15}/>}</button>)}</div>}</div><label className="search"><AppIcon name="search" size={19}/><input placeholder="Search music..." value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Clear search" onClick={()=>setQuery('')}><AppIcon name="cross-small" size={15}/></button>}</label><button className="premium-header" onClick={()=>setPremiumOpen(true)}><span className="premium-header-icon"><AppIcon name="crown_filled" size={16}/></span><span><strong>Reedance Premium</strong><small>Discover more</small></span><AppIcon name="angle-small-right" size={15}/></button><button className="profile" onClick={()=>notify('Hello, Alex!')}><img src={asset+'kendrick-lamar-portrait-musician-1.jpg'}/><AppIcon name="angle-small-down" size={17}/></button></div></header>
 <div className="top"><section className="hero" style={{backgroundImage:`url("${banner.image}")`}} aria-label="Featured music"><div className="hero-copy"><div className="badge">{banner.badge}</div><h2>{banner.title}</h2><p>{banner.description}</p><button className="play-hero" onClick={()=>{if(track.title===banner.track.title){setPlaying(!playing)}else{choose(banner.track)}}}>{playing&&track.title===banner.track.title?<AppIcon name="pause_filled" size={16}/>:<AppIcon name="play_filled" size={16}/>} {banner.action}</button></div><div className="banner-dots" aria-label="Choose featured banner">{banners.map((item,index)=><button key={index} className={index===slide?'active':''} aria-label={'Show banner '+(index+1)} aria-pressed={index===slide} onClick={()=>setSlide(index)}/>)}</div></section>
 <section className="artists"><div className="section-head"><h3>Your Top Artists</h3><button onClick={()=>notify('Your top artists')}>See More <AppIcon name="angle-small-right" size={16}/></button></div><div className="artist-grid">{filteredArtists.map(a=><button className="artist" key={a.name} onClick={()=>notify('Now exploring '+a.name)}><img src={asset+a.img}/><span><strong>{a.name}</strong><small>{a.listeners} Listeners</small></span><AppIcon name="angle-small-right" size={16}/></button>)}</div>{!filteredArtists.length&&<p className="artist-empty">No artists in this selection yet.</p>}</section></div>
 <section className="highlights"><div className="section-head"><h3>Listening Highlights</h3><span className="section-count">{filteredTracks.length} songs</span></div><div className="album-grid">{filteredTracks.map(song=><button className="album" key={song.title+'-'+song.artist} onClick={()=>choose(song)}><div className="cover"><img src={asset+song.img} alt="" loading="lazy"/>{song.premium&&<span className="premium-badge"><AppIcon name="crown_filled" size={11}/> Premium</span>}<span className="cover-play"><AppIcon name="play_filled" size={18}/></span></div><strong>{song.title}</strong><small>{song.artist}</small></button>)}</div>{!filteredTracks.length&&<p className="empty">No songs found{query?` for “${query}”`:" for this language yet"}.</p>}</section>
 <section className="highlights album-section"><div className="section-head"><h3>Albums</h3><span className="section-count">{filteredAlbums.length} albums</span></div><div className="album-grid">{filteredAlbums.map(album=><button className="album" key={album.title} onClick={()=>{const first=tracks.find(song=>song.album===album.title);if(first)choose(first);else notify('No songs available in this album yet')}}><div className="cover"><img src={asset+album.img} alt="" loading="lazy"/><span className="cover-play"><AppIcon name="play_filled" size={18}/></span></div><strong>{album.title}</strong><small>{album.artist}</small></button>)}</div>{!filteredAlbums.length&&<p className="empty">No albums found{query?` for “${query}”`:" for this language yet"}.</p>}</section><footer className="credits">Icons by <a href="https://www.flaticon.com/uicons" target="_blank" rel="noreferrer">Flaticon UIcons</a></footer>
 <div className="player"><div className="now"><img src={asset+track.img}/><div><strong>{track.title}</strong><small>{track.artist}</small></div></div><div className="transport"><button aria-label="Previous track" onClick={()=>{if(!filteredTracks.length)return;let i=filteredTracks.findIndex(a=>a.title===track.title&&a.artist===track.artist);choose(filteredTracks[i<=0?filteredTracks.length-1:i-1])}}><AppIcon name="step-backward" size={20}/></button><button aria-label={playing?'Pause':'Play'} onClick={()=>setPlaying(!playing)}>{playing?<AppIcon name="pause_filled" size={20}/>:<AppIcon name="play_filled" size={20}/>}</button><button aria-label="Next track" onClick={()=>{if(!filteredTracks.length)return;let i=filteredTracks.findIndex(a=>a.title===track.title&&a.artist===track.artist);choose(filteredTracks[(i+1)%filteredTracks.length])}}><AppIcon name="step-forward" size={20}/></button></div><div className="timeline"><span>{Math.floor(progress*192/100/60)}:{String(Math.floor(progress*192/100%60)).padStart(2,'0')}</span><input aria-label="Track progress" type="range" min="0" max="100" value={progress} onChange={e=>setProgress(+e.target.value)} style={{'--value':progress+'%'}}/><span>3:12</span></div><div className="volume"><AppIcon name="volume" size={20}/><input aria-label="Volume" type="range" value={volume} onChange={e=>setVolume(+e.target.value)} style={{'--value':volume+'%'}}/></div><div className="player-actions"><button aria-label="Favorite" className={liked?'red':''} onClick={()=>setLiked(!liked)}><AppIcon name={liked?'heart_filled':'heart'} size={20}/></button><button aria-label="Repeat" className={repeat?'red':''} onClick={()=>setRepeat(!repeat)}><AppIcon name="repeat" size={20}/></button><button aria-label="Restart track" onClick={()=>setProgress(0)}><AppIcon name="rotate-left" size={20}/></button></div></div>
 </section>{premiumOpen&&<div className="premium-backdrop" onClick={()=>setPremiumOpen(false)}><section className="premium-dialog" role="dialog" aria-modal="true" aria-labelledby="premium-title" onClick={e=>e.stopPropagation()}><button className="premium-close" aria-label="Close" onClick={()=>setPremiumOpen(false)}><AppIcon name="cross-small" size={19}/></button><span className="premium-dialog-icon"><AppIcon name="crown_filled" size={25}/></span><h2 id="premium-title">Reedance Premium</h2><p>Some songs are available with Premium. Subscription and playback are not available in this preview yet.</p><button className="premium-dialog-button" onClick={()=>setPremiumOpen(false)}>Got it</button></section></div>}{notice&&<div className="toast">{notice}</div>}</main></div>
}
createRoot(document.getElementById('root')).render(<App/>);
