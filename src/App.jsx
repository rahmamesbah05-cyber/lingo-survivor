.stage p {
          color: #aebbb2;
          font-size: 13px;
          line-height: 1.6;
        }

        footer {
          padding: 25px;
          text-align: center;
          color: #8e9b91;
          background: #06130f;
          font-size: 12px;
          letter-spacing: 2px;
        }

        @media (max-width: 600px) {
          .navbar {
            padding: 20px;
          }

          .hero {
            padding: 65px 25px;
            min-height: 520px;
          }

          .stages {
            padding: 50px 20px;
          }

          .section-heading {
            font-size: 26px;
          }
        }
      `}</style>

      <header className="navbar">
        <div>
          <div className="logo">LINGO SURVIVOR</div>
          <div className="tagline">
            THINK FAST. SPEAK SMART. SURVIVE TOGETHER.
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow">THE ULTIMATE SURVIVAL CHALLENGE</div>

        <h1>
          ONLY THE <span>BRAVE</span> SURVIVE.
        </h1>

        <p className="intro">
          Stranded on a mysterious island, your English skills
          are your greatest weapon. Make decisions, build
          alliances, solve challenges and fight to survive.
        </p>

        <div className="buttons">
          <button className="btn">CREATE ROOM</button>
          <button className="btn secondary">JOIN ROOM</button>
        </div>
      </section>

      <section className="stages">
        <div className="section-title">YOUR JOURNEY BEGINS</div>
        <h2 className="section-heading">FIVE STAGES. ONE SURVIVOR.</h2>

        <div className="stage-grid">
          {stages.map((stage) => (
            <article className="stage" key={stage.number}>
              <div className="stage-number">{stage.number}</div>
              <div className="stage-icon">{stage.icon}</div>
              <h3>{stage.title}</h3>
              <p>{stage.description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer>
        LINGO CLUB · THINK FAST. SPEAK SMART. SURVIVE TOGETHER.
      </footer>
    </main>
  );
}
