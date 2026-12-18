import React from 'react';

const stages = [
  { number: '01', name: 'THE SHIPWRECK', place: 'The Lost Shore', icon: '⚓', status: 'FIRST CHALLENGE', color: '#d69a52' },
  { number: '02', name: 'THE DISASTER', place: 'Storm Valley', icon: '⛈️', status: 'LOCKED', color: '#65a8c4' },
  { number: '03', name: 'THE SECRET MAP', place: 'Ancient Jungle', icon: '🗺️', status: 'LOCKED', color: '#7eae78' },
  { number: '04', name: 'ALLIANCES & BETRAYAL', place: 'Hidden Camp', icon: '🗡️', status: 'LOCKED', color: '#c18a72' },
  { number: '05', name: 'THE FINAL ESCAPE', place: 'The Last Horizon', icon: '🔥', status: 'LOCKED', color: '#df8052' }
];

export default function App() {
  return (
    <main style={{
      minHeight: '100vh',
      color: '#fff',
      fontFamily: 'Arial, sans-serif',
      background: '#071b20',
      overflow: 'hidden'
    }}>
      <style>{
        * { box-sizing: border-box; }
        body { margin: 0; }
        button { cursor: pointer; font: inherit; }
        .hero {
          min-height: 680px;
          position: relative;
          background:
            linear-gradient(90deg,rgba(3,16,20,.92),rgba(3,16,20,.25)),
            linear-gradient(0deg,#071b20 0%,transparent 45%),
            url('https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=2000&q=90') center/cover;
          display: flex;
          flex-direction: column;
        }
        .nav {
          display:flex; justify-content:space-between; align-items:center;
          padding:25px 7%; border-bottom:1px solid #ffffff22;
        }
        .logo { letter-spacing:4px; font-size:20px; font-weight:900; }
        .logo span { color:#e9a75c; }
        .hero-content { padding:110px 9% 80px; max-width:760px; }
        .eyebrow { color:#e9ad68; letter-spacing:5px; font-size:12px; font-weight:bold; }
        .hero h1 { font-size:clamp(48px,8vw,92px); line-height:.95; margin:22px 0; letter-spacing:2px; }
        .hero h1 span { color:#e9a75c; }
        .subtitle { color:#d0d8d4; font-size:17px; line-height:1.8; max-width:480px; }
        .actions { display:flex; gap:15px; flex-wrap:wrap; margin-top:32px; }
        .primary,.secondary {
          padding:17px 28px; border-radius:4px; font-weight:bold;
          letter-spacing:1px; transition:.25s;
        }
        .primary { background:#d9954c; color:#14201d; border:1px solid #d9954c; }
        .secondary { background:#ffffff12; color:white; border:1px solid #ffffff77; }
        .primary:hover,.secondary:hover { transform:translateY(-4px); }
        .section { padding:65px 7%; }
        .section-title { font-size:30px; letter-spacing:2px; }
        .section-sub { color:#9aada7; margin-top:8px; }
        .stages {
          display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr));
          gap:16px; margin-top:30px;
        }
        .stage {
          min-height:210px; padding:22px; border:1px solid #ffffff20;
          background:linear-gradient(145deg,#173b38,#0b2427);
          border-radius:7px; position:relative; transition:.3s;
        }
        .stage:hover { transform:translateY(-7px); border-color:#d9954c; }
        .stage-number { color:#d9954c; font-size:12px; letter-spacing:3px; }
        .stage-icon { font-size:35px; margin:22px 0; }
        .stage h3 { font-size:15px; letter-spacing:1px; }
        .stage p { color:#a8bbb3; font-size:12px; }
        .status { color:#dca76b; font-size:10px; letter-spacing:2px; margin-top:22px; }
        .bottom {
          padding:30px 7%; background:#041316; color:#8ea39b;
          display:flex; justify-content:space-between; gap:15px; flex-wrap:wrap;
          font-size:12px; letter-spacing:1px;
        }
        @media(max-width:600px) {
          .hero { min-height:620px; }
          .nav { padding:20px; }
          .hero-content { padding:100px 25px 60px; }
          .section { padding:45px 20px; }
          .section-title { font-size:23px; }
        }
      }</style>
<section className="hero">
        <nav className="nav">
          <div className="logo">LINGO <span>SURVIVOR</span></div>
          <div style={{fontSize:12,color:'#c5d6ce',letterSpacing:2}}>● LINGO CLUB</div>
        </nav>

        <div className="hero-content">
          <div className="eyebrow">AN UNFORGETTABLE ADVENTURE</div>
          <h1>ONLY THE<br/><span>BRAVE</span><br/>SURVIVE.</h1>
          <p className="subtitle">
            One mysterious island. Five dangerous challenges.
            Your team must think fast, speak smart and survive together.
          </p>
          <div className="actions">
            <button className="primary">CREATE ROOM ↗</button>
            <button className="secondary">JOIN A ROOM</button>
          </div>
          <p style={{fontSize:11,letterSpacing:2,color:'#c0c9c2',marginTop:35}}>
            10–20 PLAYERS &nbsp; • &nbsp; 5 CHALLENGES &nbsp; • &nbsp; ONE WINNING TEAM
          </p>
        </div>
      </section>

      <section className="section">
        <div className="eyebrow">YOUR JOURNEY BEGINS HERE</div>
        <h2 className="section-title">EXPLORE THE ISLAND</h2>
        <p className="section-sub">Five stages stand between you and your escape.</p>

        <div className="stages">
          {stages.map(stage => (
            <article className="stage" key={stage.number}>
              <div className="stage-number">STAGE {stage.number}</div>
              <div className="stage-icon">{stage.icon}</div>
              <h3>{stage.name}</h3>
              <p>{stage.place}</p>
              <div className="status">{stage.status}</div>
            </article>
          ))}
        </div>
      </section>

      <footer className="bottom">
        <span>LINGO SURVIVOR © 2026</span>
        <span>THINK FAST. SPEAK SMART. SURVIVE TOGETHER.</span>
      </footer>
    </main>
  );
}
