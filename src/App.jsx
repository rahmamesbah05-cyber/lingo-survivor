
import React, { useState, useEffect } from 'react';

import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signInAnonymously
} from './firebase';

import { signOut } from 'firebase/auth';

import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  onSnapshot,
  serverTimestamp,
  runTransaction
} from 'firebase/firestore';

const TEACHER_EMAIL = 'rahmamesbah05@gmail.com';

const TEAMS = [
  { id: 'wolf', name: 'Wolf Tribe', symbol: '🐺' },
  { id: 'eagle', name: 'Eagle Tribe', symbol: '🦅' },
  { id: 'snake', name: 'Snake Tribe', symbol: '🐍' },
  { id: 'lion', name: 'Lion Tribe', symbol: '🦁' }
];

const LEVELS = [
  {
    id: 1,
    title: 'THE LOST MAP',
    subtitle: 'Find the hidden treasure',
    icon: '🗺️',
    challenges: [
      {
        question: 'A treasure map says: "Find the place where the sky meets the sea." Where should the pirates look?',
        options: [
          'Under the water',
          'At the horizon',
          'Inside a cave',
          'Near a mountain'
        ],
        answer: 1,
        explanation: 'The horizon is the line where the sky seems to meet the sea.'
      },
      {
        question: 'A pirate captain gives his crew the wrong directions to avoid an enemy ship. What is he doing?',
        options: [
          'Making a mistake',
          'Lying on purpose',
          'Asking for help',
          'Giving a warning'
        ],
        answer: 1,
        explanation: 'He is using deception: making someone believe something that is not true.'
      }
    ]
  },
  {
    id: 2,
    title: 'THE MUTINY',
    subtitle: "Survive the crew's rebellion",
    icon: '⚔️',
    challenges: [
      {
        question: 'The crew is unhappy with their captain. They decide to remove him from power. What is this called?',
        options: [
          'A battle',
          'A mutiny',
          'A journey',
          'A rescue'
        ],
        answer: 1,
        explanation: 'A mutiny is a rebellion against the person in charge of a ship.'
      },
      {
        question: 'What could help a pirate crew avoid fights over treasure?',
        options: [
          'Let everyone take what they want.',
          'Give everything to the captain.',
          'Agree on rules before sharing.',
          'Let the strongest pirate decide.'
        ],
        answer: 2,
        explanation: 'Agreed rules help the crew share treasure fairly and avoid arguments.'
      }
    ]
  },
  {
    id: 3,
    title: 'THE GHOST SHIP',
    subtitle: 'Discover the mystery at sea',
    icon: '🚢',
    challenges: [
      {
        question: 'A ship is found drifting at sea with no people on board. Its supplies are still there. What is the best description?',
        options: [
          'A fishing boat',
          'An abandoned ship',
          'A rescue ship',
          'A royal ship'
        ],
        answer: 1,
        explanation: 'An abandoned ship is a vessel left without its crew.'
      },
      {
        question: 'A pirate ship needs to move forward, but the wind is blowing in the wrong direction. What can the sailors do?',
        options: [
          'Turn the ship from side to side.',
          'Stop the ship forever.',
          'Throw the sails into the sea.',
          'Jump into the water.'
        ],
        answer: 0,
        explanation: 'Sailors can change direction in a zigzag pattern to move against the wind.'
      }
    ]
  },
  {
    id: 4,
    title: 'THE FINAL ESCAPE',
    subtitle: 'Escape with the legendary treasure',
    icon: '💀',
    challenges: [
      {
        question: 'A pirate finds a treasure chest but refuses to share it with the crew. Which word best describes his behaviour?',
        options: [
          'Generous',
          'Selfish',
          'Honest',
          'Courageous'
        ],
        answer: 1,
        explanation: 'A selfish person thinks only about their own needs and interests.'
      },
      {
        question: 'The captain says: "We must abandon ship!" What does he mean?',
        options: [
          'Repair the ship.',
          'Leave the ship.',
          'Attack another ship.',
          'Hide the treasure.'
        ],
        answer: 1,
        explanation: 'To abandon ship means to leave it, usually because it is dangerous.'
      }
    ]
  }
];

const INITIAL_SCORES = {
  wolf: 0,
  eagle: 0,
  snake: 0,
  lion: 0
};

function getChallengeIndex(levelId, questionIndex = 0) {
  return (levelId - 1) * 2 + questionIndex;
}

function getLevelFromIndex(index) {
  return Math.min(4, Math.floor(index / 2) + 1);
}

function getChallenge(index) {
  const levelId = getLevelFromIndex(index);
  const level = LEVELS[levelId - 1];
  const questionIndex = index % 2;

  return {
    ...level.challenges[questionIndex],
    level: level.id,
    title: level.title,
    description: level.subtitle
  };
}

export default function App() {
  const [screen, setScreen] = useState('home');
  const [islandView, setIslandView] = useState('map');

  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [players, setPlayers] = useState([]);
  const [roomData, setRoomData] = useState(null);
  const [role, setRole] = useState('');
  const [myTeam, setMyTeam] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const currentIndex = roomData?.currentChallengeIndex ?? 0;
  const currentChallenge = getChallenge(currentIndex);

  const scores = roomData?.scores || INITIAL_SCORES;
  const eliminatedTeams = roomData?.eliminatedTeams || [];
  const unlockedLevel = roomData?.unlockedLevel || 1;

  const myTeamData = TEAMS.find(team => team.id === myTeam);

  const activeTeams = TEAMS.filter(
    team => !eliminatedTeams.includes(team.id)
  );

  const winningTeam = [...activeTeams].sort(
    (a, b) => (scores[b.id] || 0) - (scores[a.id] || 0)
  )[0];

  async function teacherLogin() {
    try {
      setBusy(true);

      const result = await signInWithPopup(auth, googleProvider);

      if (
        result.user.email !== TEACHER_EMAIL ||
        !result.user.emailVerified
      ) {
        await signOut(auth);
        alert('This Google account is not authorized as teacher.');
        return;
      }

      setPreviewMode(false);
      setRole('teacher');
      setScreen('create');

    } catch (error) {
      alert(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function teacherPreview() {
    try {
      setBusy(true);

      let user = auth.currentUser;

      if (
        !user ||
        user.email !== TEACHER_EMAIL ||
        !user.emailVerified
      ) {
        const result = await signInWithPopup(auth, googleProvider);
        user = result.user;
      }

      if (
        user.email !== TEACHER_EMAIL ||
        !user.emailVerified
      ) {
        await signOut(auth);
        alert('This account is not authorized as teacher.');
        return;
      }

      setPreviewMode(true);
      setRole('teacher');
      setRoomCode('PREVIEW');
      setMyTeam('wolf');
      setPlayers([]);
      setIslandView('map');

      setRoomData({
        status: 'started',
        currentChallengeIndex: 0,
        unlockedLevel: 1,
        scores: { ...INITIAL_SCORES },
        eliminatedTeams: [],
        answerRevealed: false
      });

      setScreen('island');

    } catch (error) {
      alert(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function createGame() {
    if (!name.trim()) {
      return alert('Enter your name.');
    }

    if (auth.currentUser?.email !== TEACHER_EMAIL) {
      return alert('Please sign in as teacher first.');
    }

    try {
      setBusy(true);

      let code;
      let roomRef;
      let exists = true;

      while (exists) {
        code = Math.random().toString(36).substring(2, 8).toUpperCase();
        roomRef = doc(db, 'rooms', code);
        const existing = await getDoc(roomRef);
        exists = existing.exists();
      }

      await setDoc(roomRef, {
        roomCode: code,
        teacherUid: auth.currentUser.uid,
        teacherEmail: auth.currentUser.email,
        teacherName: name.trim(),
        status: 'waiting',
        playerCount: 0,
        teamCounts: {
          wolf: 0,
          eagle: 0,
          snake: 0,
          lion: 0
        },
        currentChallengeIndex: 0,
        unlockedLevel: 1,
        scores: { ...INITIAL_SCORES },
        eliminatedTeams: [],
        answerRevealed: false,
        createdAt: serverTimestamp()
      });

      setPreviewMode(false);
      setRoomCode(code);
      setRole('teacher');
      setScreen('lobby');

    } catch (error) {
      alert('Could not create room: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function joinGame() {
    if (!name.trim() || !roomCode.trim()) {
      return alert('Enter your name and room code.');
    }

    try {
      setBusy(true);

      let user = auth.currentUser;

      if (!user || !user.isAnonymous) {
        const result = await signInAnonymously(auth);
        user = result.user;
      }

      const code = roomCode.trim().toUpperCase();
      const roomRef = doc(db, 'rooms', code);
      const playerRef = doc(db, 'rooms', code, 'players', user.uid);

      const assignedTeam = await runTransaction(db, async transaction => {
        const roomSnapshot = await transaction.get(roomRef);
        const playerSnapshot = await transaction.get(playerRef);

        if (!roomSnapshot.exists()) {
          throw new Error('Room not found. Check the code.');
        }

        const room = roomSnapshot.data();

        if (room.status !== 'waiting') {
          throw new Error('This game has already started.');
        }

        if (playerSnapshot.exists()) {
          return playerSnapshot.data().teamId;
        }

        const count = room.playerCount || 0;

        if (count >= 20) {
          throw new Error('The room is full. Maximum 20 players.');
        }

        const teamCounts = room.teamCounts || {
          wolf: 0,
          eagle: 0,
          snake: 0,
          lion: 0
        };

        const team = TEAMS.find(
          item => (teamCounts[item.id] || 0) < 5
        );

        if (!team) {
          throw new Error('All teams are full.');
        }

        transaction.set(playerRef, {
          uid: user.uid,
          name: name.trim(),
          teamId: team.id,
          teamName: team.name,
          joinedAt: serverTimestamp()
        });

        transaction.update(roomRef, {
          playerCount: count + 1,
          teamCounts: {
            ...teamCounts,
            [team.id]: (teamCounts[team.id] || 0) + 1
          }
        });

        return team.id;
      });

      setPreviewMode(false);
      setMyTeam(assignedTeam);
      setRoomCode(code);
      setRole('player');
      setScreen('lobby');

    } catch (error) {
      alert('Could not join room: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function startGame() {
    if (role !== 'teacher' || !roomCode) return;

    if (players.length !== 20) {
      return alert('You need exactly 20 players to start the game.');
    }

    try {
      setBusy(true);

      await updateDoc(doc(db, 'rooms', roomCode), {
        status: 'started',
        currentChallengeIndex: 0,
        unlockedLevel: 1,
        scores: { ...INITIAL_SCORES },
        eliminatedTeams: [],
        answerRevealed: false,
        startedAt: serverTimestamp()
      });

      setIslandView('map');

    } catch (error) {
      alert('Could not start game: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateGame(fields) {
    if (role !== 'teacher' || !roomCode) return;

    if (previewMode) {
      setRoomData(previous => ({
        ...previous,
        ...fields
      }));
      return;
    }

    try {
      setBusy(true);
      await updateDoc(doc(db, 'rooms', roomCode), fields);
    } catch (error) {
      alert('Game update failed: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function chooseLevel(levelId) {
    if (roomData?.status !== 'started') return;

    if (levelId > unlockedLevel) {
      alert('This level is locked! Complete the previous level first.');
      return;
    }

    const firstChallenge = getChallengeIndex(levelId);

    if (previewMode) {
      setRoomData(previous => ({
        ...previous,
        currentChallengeIndex: firstChallenge,
        answerRevealed: false
      }));

      setIslandView('challenge');
      return;
    }

    try {
      setBusy(true);

      await updateDoc(doc(db, 'rooms', roomCode), {
        currentChallengeIndex: firstChallenge,
        answerRevealed: false
      });

      setIslandView('challenge');

    } catch (error) {
      alert(
        'Could not choose this level. Check your Firestore security rules: ' +
        error.message
      );
    } finally {
      setBusy(false);
    }
  }

  async function revealAnswer() {
    await updateGame({ answerRevealed: true });
  }

  async function awardPoint(teamId) {
    if (eliminatedTeams.includes(teamId)) return;

    await updateGame({
      scores: {
        ...scores,
        [teamId]: (scores[teamId] || 0) + 1
      }
    });
  }

  async function removePoint(teamId) {
    await updateGame({
      scores: {
        ...scores,
        [teamId]: Math.max(0, (scores[teamId] || 0) - 1)
      }
    });
  }

  async function nextChallenge() {
    if (role !== 'teacher') return;

    const levelId = getLevelFromIndex(currentIndex);
    const nextInLevel = currentIndex + 1;

    if (nextInLevel < getChallengeIndex(levelId + 1)) {
      await updateGame({
        currentChallengeIndex: nextInLevel,
        answerRevealed: false
      });
      return;
    }

    if (levelId < 4) {
      await updateGame({
        unlockedLevel: Math.max(unlockedLevel, levelId + 1),
        answerRevealed: false
      });
    }

    setIslandView('map');
  }

  async function eliminateTeam(teamId) {
    if (!window.confirm('Eliminate this team?')) return;

    const updated = [...eliminatedTeams, teamId];

    if (updated.length >= 3) {
      await updateGame({
        eliminatedTeams: updated,
        status: 'finished',
        finishedAt: serverTimestamp()
      });
      return;
    }

    await updateGame({ eliminatedTeams: updated });
  }

  async function finishGame() {
    if (!window.confirm('Finish the game now?')) return;

    await updateGame({
      status: 'finished',
      finishedAt: serverTimestamp()
    });
  }

  function exitPreview() {
    setPreviewMode(false);
    setRoomData(null);
    setRoomCode('');
    setMyTeam('');
    setIslandView('map');
    setScreen('home');
  }

  useEffect(() => {
    if (previewMode) return;

    if (!roomCode || !['lobby', 'island'].includes(screen)) return;

    const roomRef = doc(db, 'rooms', roomCode);
    const playersRef = collection(db, 'rooms', roomCode, 'players');

    const unsubscribeRoom = onSnapshot(
      roomRef,
      snapshot => {
        if (!snapshot.exists()) return;

        const data = snapshot.data();
        setRoomData(data);

        if (data.status === 'started' || data.status === 'finished') {
          setScreen('island');
        }
      },
      error => alert('Could not load game: ' + error.message)
    );

    const unsubscribePlayers = onSnapshot(
      playersRef,
      snapshot => {
        const list = snapshot.docs.map(item => item.data());
        setPlayers(list);

        const me = list.find(
          player => player.uid === auth.currentUser?.uid
        );

        if (me) setMyTeam(me.teamId);
      },
      error => alert('Could not load players: ' + error.message)
    );

    return () => {
      unsubscribeRoom();
      unsubscribePlayers();
    };
  }, [screen, roomCode, previewMode]);

  return (
    <main className={`game ${screen === 'island' ? 'island-mode' : 'home-mode'}`}>
      <div className="adventure-scene">

        {screen !== 'island' && (
          <header className="brand">
            <div className="brand-emblem">
              <span>✥</span>
            </div>

            <p className="brand-kicker">THE ULTIMATE ADVENTURE</p>
            <h1 className="brand-title">LINGO</h1>
            <h2 className="brand-subtitle">SURVIVOR</h2>

            <div className="title-ornament">
              <span>✧</span>
              <span className="ornament-line"></span>
              <span>✧</span>
            </div>

            <p className="tagline">
              Think Fast. Speak Smart. Survive Together.
            </p>
          </header>
        )}

        {screen === 'home' && (
          <section className="menu">
            <p className="menu-intro">CHOOSE YOUR DESTINY</p>

            <button className="wood-button" onClick={teacherLogin} disabled={busy}>
              <span className="plank-symbol">✦</span>
              <span>{busy ? 'PLEASE WAIT...' : 'TEACHER • CREATE GAME'}</span>
              <span className="plank-arrow">›</span>
            </button>

            <button className="wood-button" onClick={() => setScreen('join')}>
              <span className="plank-symbol">✧</span>
              <span>JOIN THE ADVENTURE</span>
              <span className="plank-arrow">›</span>
            </button>

            <button className="wood-button" onClick={teacherPreview} disabled={busy}>
              <span className="plank-symbol">✦</span>
              <span>{busy ? 'PLEASE WAIT...' : 'TEACHER PREVIEW'}</span>
              <span className="plank-arrow">›</span>
            </button>
          </section>
        )}

        {screen === 'create' && (
          <section className="menu form-menu">
            <p className="menu-intro">YOUR EXPEDITION STARTS HERE</p>
            <h2 className="screen-title">CREATE YOUR GAME</h2>

            <input
              placeholder="Enter your name"
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <button className="wood-button" onClick={createGame} disabled={busy}>
              <span className="plank-symbol">✦</span>
              <span>{busy ? 'CREATING...' : 'CREATE ROOM'}</span>
              <span className="plank-arrow">›</span>
            </button>

            <button className="wood-button back-button" onClick={() => setScreen('home')}>
              <span className="plank-symbol">‹</span>
              <span>GO BACK</span>
              <span className="plank-arrow">‹</span>
            </button>
          </section>
        )}

        {screen === 'join' && (
          <section className="menu form-menu">
            <p className="menu-intro">THE ISLAND IS WAITING</p>
            <h2 className="screen-title">JOIN THE ADVENTURE</h2>

            <input
              placeholder="Your adventurer name"
              value={name}
              onChange={e => setName(e.target.value)}
            />

            <input
              placeholder="Enter room code"
              value={roomCode}
              onChange={e => setRoomCode(e.target.value.toUpperCase())}
            />

            <button className="wood-button" onClick={joinGame} disabled={busy}>
              <span className="plank-symbol">✦</span>
              <span>{busy ? 'JOINING...' : 'ENTER THE ISLAND'}</span>
              <span className="plank-arrow">›</span>
            </button>

            <button className="wood-button back-button" onClick={() => setScreen('home')}>
              <span className="plank-symbol">‹</span>
              <span>GO BACK</span>
              <span className="plank-arrow">‹</span>
            </button>
          </section>
        )}

        {screen === 'lobby' && (
          <section className="menu lobby-menu">
            <p className="menu-intro">THE EXPEDITION IS GATHERING</p>
            <h2 className="screen-title">SURVIVOR LOBBY</h2>

            <p className="muted">YOUR ROOM CODE</p>
            <div className="code">{roomCode}</div>

            <h3 className="players-title">SURVIVORS ({players.length}/20)</h3>

            <p className="muted">
              {players.length < 20
                ? `Waiting for ${20 - players.length} more players...`
                : 'All survivors have arrived!'}
            </p>

            {TEAMS.map(team => {
              const members = players.filter(player => player.teamId === team.id);

              return (
                <div className="team-card" key={team.id}>
                  <h3>{team.symbol} {team.name} ({members.length}/5)</h3>
                  {members.map(player => (
                    <div className="player" key={player.uid}>✦ {player.name}</div>
                  ))}
                </div>
              );
            })}

            {role === 'teacher' && (
              <button className="wood-button" onClick={startGame} disabled={busy || players.length !== 20}>
                <span className="plank-symbol">✦</span>
                <span>{busy ? 'STARTING...' : 'START GAME'}</span>
                <span className="plank-arrow">›</span>
              </button>
            )}

            {role === 'player' && (
              <p className="muted">
                Your team: {myTeamData?.symbol} {myTeamData?.name || 'Waiting...'}
                <br />
                Waiting for the teacher to start the game...
              </p>
            )}
          </section>
        )}

        {screen === 'island' && roomData && (
          <section className="menu island-menu">

            {previewMode && (
              <p className="muted">✨ TEACHER PREVIEW MODE — TEST GAME ONLY</p>
            )}

            <p className="menu-intro">
              {roomData.status === 'finished'
                ? 'THE EXPEDITION IS COMPLETE'
                : 'THE EXPEDITION HAS BEGUN'}
            </p>

            <h2 className="screen-title">
              {roomData.status === 'finished' ? 'THE SURVIVORS' : 'WELCOME TO THE ISLAND'}
            </h2>

            <p className="muted">Room: {roomCode}</p>

            <div className="team-card">
              <h3>
                {myTeamData?.symbol || '🌴'} YOUR TRIBE
              </h3>
              <p>{myTeamData?.name || 'Teacher Explorer'}</p>
              <p>
                {myTeamData
                  ? `${scores[myTeamData.id] || 0} POINTS`
                  : 'EXPLORING THE ISLAND'}
              </p>
            </div>

            {roomData.status === 'started' && islandView === 'map' && (
              <>
                <h2 className="screen-title">CHOOSE YOUR DESTINATION</h2>
                <p className="muted">
                  Complete each level to unlock the next destination.
                </p>

                <div className="island-levels">
                  {LEVELS.map(level => {
                    const isUnlocked = level.id <= unlockedLevel;

                    return (
                      <button
                        key={level.id}
                        className={`wood-button level-button ${isUnlocked ? 'unlocked' : 'locked'}`}
                        onClick={() => chooseLevel(level.id)}
                        disabled={busy || !isUnlocked}
                      >
                        <span className="plank-symbol">
                          {isUnlocked ? level.icon : '🔒'}
                        </span>

                        <span>
                          LEVEL {level.id} • {level.title}
                          <small>
                            {isUnlocked ? level.subtitle : 'Complete the previous level to unlock'}
                          </small>
                        </span>

                        <span className="plank-arrow">
                          {isUnlocked ? '›' : '×'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {role === 'player' && (
                  <p className="muted">
                    Choose an unlocked destination with your team.
                  </p>
                )}
              </>
            )}

            {roomData.status === 'started' && islandView === 'challenge' && (
              <>
                {/* LEVEL TITLE IN ITS OWN BOX */}
                <div className="team-card challenge-title-card">
                  <p className="menu-intro">
                    LEVEL {currentChallenge.level} OF 4
                  </p>

                  <div className="player challenge-title-box">
                    <h2>{currentChallenge.title}</h2>
                  </div>

                  <p>{currentChallenge.description}</p>
                </div>

                {/* QUESTION IN ITS OWN BOX */}
                <div className="team-card question-card">
                  <h3>⚔️ THE CHALLENGE</h3>

                  <div className="player question-box">
                    <p>{currentChallenge.question}</p>
                  </div>

                  {/* ANSWER OPTIONS */}
                  {currentChallenge.options.map((option, index) => (
                    <div className="player answer-option" key={index}>
                      {String.fromCharCode(65 + index)}. {option}
                    </div>
                  ))}

                  {/* CORRECT ANSWER */}
                  {roomData.answerRevealed && (
                    <div className="player correct-answer">
                      <strong>
                        Correct answer: {String.fromCharCode(65 + currentChallenge.answer)}
                      </strong>
                      <p>{currentChallenge.explanation}</p>
                    </div>
                  )}
                </div>

                {role === 'teacher' && (
                  <>
                    <div className="team-card">
                      <h3>🎮 TEACHER CONTROL PANEL</h3>

                      <button
                        className="wood-button"
                        onClick={revealAnswer}
                        disabled={busy || roomData.answerRevealed}
                      >
                        REVEAL ANSWER
                      </button>

                      <button
                        className="wood-button"
                        onClick={nextChallenge}
                        disabled={busy}
                      >
                        NEXT CHALLENGE
                      </button>

                      <button
                        className="wood-button back-button"
                        onClick={() => setIslandView('map')}
                      >
                        BACK TO ISLAND MAP
                      </button>
                    </div>

                    <div className="team-card">
                      <h3>AWARD POINTS</h3>

                      {TEAMS.map(team => (
                        <div key={team.id}>
                          <p className="player">
                            {team.symbol} {team.name}: {scores[team.id] || 0}
                          </p>

                          <button
                            className="wood-button"
                            onClick={() => awardPoint(team.id)}
                            disabled={busy || eliminatedTeams.includes(team.id)}
                          >
                            +1 POINT
                          </button>

                          <button
                            className="wood-button back-button"
                            onClick={() => removePoint(team.id)}
                            disabled={busy || (scores[team.id] || 0) === 0}
                          >
                            -1 POINT
                          </button>

                          <button
                            className="wood-button back-button"
                            onClick={() => eliminateTeam(team.id)}
                            disabled={busy || eliminatedTeams.includes(team.id)}
                          >
                            ELIMINATE TEAM
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {role === 'player' && (
                  <button
                    className="wood-button back-button"
                    onClick={() => setIslandView('map')}
                  >
                    BACK TO ISLAND MAP
                  </button>
                )}
              </>
            )}

            <div className="team-card">
              <h3>🏆 TEAM LEADERBOARD</h3>
              {TEAMS.map(team => (
                <div className="player" key={team.id}>
                  {team.symbol} {team.name} — {scores[team.id] || 0} points
                  {eliminatedTeams.includes(team.id) && ' — ELIMINATED'}
                </div>
              ))}
            </div>

            {roomData.status === 'finished' && (
              <div className="team-card">
                <h2>🏆 THE WINNER</h2>
                <h3>
                  {winningTeam
                    ? `${winningTeam.symbol} ${winningTeam.name}`
                    : 'No winner'}
                </h3>
              </div>
            )}

            {role === 'teacher' && roomData.status === 'started' && (
              <button className="wood-button back-button" onClick={finishGame}>
                FINISH GAME
              </button>
            )}

            {previewMode && (
              <button className="wood-button back-button" onClick={exitPreview}>
                EXIT PREVIEW
              </button>
            )}

            {!previewMode && roomData.status === 'finished' && role === 'teacher' && (
              <button className="wood-button" onClick={() => setScreen('home')}>
                BACK TO HOME
              </button>
            )}
          </section>
        )}

        {screen !== 'island' && (
          <footer className="game-footer">✧ LINGO CLUB ✧</footer>
        )}
      </div>
    </main>
  );
}

