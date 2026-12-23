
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

const EMPTY_ANSWERS = {
  wolf: null,
  eagle: null,
  snake: null,
  lion: null
};

const LEVELS = [
  {
    id: 1,
    title: 'THE MISSING COMPASS',
    subtitle: 'Question your assumptions',
    icon: '🧭',
    challenges: [
      {
        question: 'A pirate crew reaches an island using a compass that points north only when the ship is moving. Once they stop, the needle begins spinning. The captain claims the compass is broken. An old sailor disagrees. What is the strongest reason for his disagreement?',
        options: [
          'The compass may be responding to something that changes when the ship stops.',
          'A compass cannot function accurately near an island.',
          'The captain has mistaken the direction of the island for north.',
          "The needle's movement proves that someone has tampered with it."
        ],
        answer: 0,
        explanation: 'The key clue is the change in needle behaviour when ship stops. It suggests movement may be connected to an external condition, although exact cause is not established.'
      }
    ]
  },
  {
    id: 2,
    title: 'THE CONVENIENT WITNESS',
    subtitle: 'Separate facts from assumptions',
    icon: '⚖️',
    challenges: [
      {
        question: 'After a mutiny, three pirates are questioned. One says he saw the first officer leave the captain\'s cabin before the alarm. Another confirms seeing him near the stairs. The third insists the first officer never left the deck. Later, it is discovered that the alarm had been deliberately delayed. Which detail most seriously weakens the third pirate\'s testimony?',
        options: [
          'He was the only witness who claimed the officer stayed on deck.',
          'The delayed alarm means the timeline used to judge the officer\'s movements may be unreliable.',
          'The first two witnesses may have agreed on their stories beforehand.',
          'The officer had a reason to visit the captain\'s cabin.'
        ],
        answer: 1,
        explanation: 'A deliberately delayed alarm makes the assumed sequence of events unreliable. Without a trustworthy timeline, the witness’s claim cannot be evaluated as confidently.'
      }
    ]
  },
  {
    id: 3,
    title: 'THE PRICE OF LOYALTY',
    subtitle: 'Read between the lines',
    icon: '💰',
    challenges: [
      {
        question: 'The captain announces that whoever identifies the traitor will receive half the treasure. Immediately, the crew begins accusing one another. Yet the captain already knows who the traitor is. What is the most plausible strategic purpose behind his announcement?',
        options: [
          'To make the traitor confess by offering an incentive to the others.',
          'To identify which crew members are willing to sacrifice loyalty for personal gain.',
          'To create conflict that will distract the crew from the treasure\'s location.',
          'To test whether the crew trusts his judgement more than their own.'
        ],
        answer: 1,
        explanation: 'Since the captain already knows the traitor’s identity, the reward is more plausibly a test of the crew. Their reactions reveal who is willing to betray trust for personal gain.'
      }
    ]
  },
  {
    id: 4,
    title: 'THE LAST MESSAGE',
    subtitle: 'Decipher the final mystery',
    icon: '💀',
    challenges: [
      {
        question: 'A dying pirate leaves the following message: “The treasure is safe where no man has buried it. Seek the place where the dead are remembered, but never mourned.” The crew searches the island and finds three locations: a cemetery where pirates are buried; a ruined theatre where the crew once celebrated a victory; and a memorial wall bearing the names of sailors lost at sea. Which location best fits the message, and why?',
        options: [
          'The cemetery, because the dead are physically present there.',
          'The theatre, because memories of the dead can survive through stories.',
          'The memorial wall, because it commemorates the dead without necessarily being a place of burial or mourning.',
          'Any of the three, because the message deliberately avoids identifying a specific location.'
        ],
        answer: 2,
        explanation: 'The memorial wall is the strongest fit: it preserves the names and memory of the dead without being a burial place or necessarily a place of mourning.'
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

function getChallengeIndex(levelId) {
  return levelId - 1;
}

function getLevelFromIndex(index) {
  return Math.min(4, Math.max(1, index + 1));
}

function getChallenge(index) {
  const levelId = getLevelFromIndex(index);
  const level = LEVELS[levelId - 1];

  return {
    ...level.challenges[0],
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
  const [submittedAnswers, setSubmittedAnswers] = useState([]);

  const [role, setRole] = useState('');
  const [myTeam, setMyTeam] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  // Players choose levels locally. The teacher controls the shared room index.
  const [playerChallengeIndex, setPlayerChallengeIndex] = useState(0);

  const currentIndex =
    role === 'player'
      ? playerChallengeIndex
      : roomData?.currentChallengeIndex ?? 0;

  const currentChallenge = getChallenge(currentIndex);

  const scores = roomData?.scores || INITIAL_SCORES;
  const eliminatedTeams = roomData?.eliminatedTeams || [];
  const unlockedLevel = roomData?.unlockedLevel || 1;

  const revealedLevels = roomData?.revealedLevels || [];

  const isCurrentLevelRevealed =
    revealedLevels.includes(currentIndex);

  const myTeamData = TEAMS.find(team => team.id === myTeam);

  const mySubmittedAnswer = submittedAnswers.find(
    answer =>
      answer.uid === auth.currentUser?.uid &&
      answer.challengeIndex === currentIndex
  );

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
      setSubmittedAnswers([]);
      setPlayerChallengeIndex(0);
      setIslandView('map');

      setRoomData({
        status: 'started',
        currentChallengeIndex: 0,
        unlockedLevel: 1,
        scores: { ...INITIAL_SCORES },
        eliminatedTeams: [],
        answerRevealed: false,
        revealedLevels: [],
        teamAnswers: { ...EMPTY_ANSWERS }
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
        revealedLevels: [],
        teamAnswers: { ...EMPTY_ANSWERS },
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

        const teamCounts = room.teamCounts || { ...EMPTY_ANSWERS };

        const team = TEAMS.find(
          item => (teamCounts[item.id] || 0) === 0
        );

        if (!team) {
          throw new Error('All four teams already have a player.');
        }

        const count = room.playerCount || 0;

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
            [team.id]: 1
          }
        });

        return team.id;
      });

      setPreviewMode(false);
      setMyTeam(assignedTeam);
      setPlayerChallengeIndex(0);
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

    const allTeamsJoined = TEAMS.every(team =>
      players.some(player => player.teamId === team.id)
    );

    if (players.length !== 4 || !allTeamsJoined) {
      return alert('All four teams must join before starting the game.');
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
        revealedLevels: [],
        teamAnswers: { ...EMPTY_ANSWERS },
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

    // Player level selection is local and does not update the shared room.
    if (role === 'player') {
      setPlayerChallengeIndex(firstChallenge);
      setIslandView('challenge');
      return;
    }

    if (role !== 'teacher') return;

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

  async function selectAnswer(answerIndex) {
    if (
      role !== 'player' ||
      !myTeam ||
      isCurrentLevelRevealed ||
      roomData?.status !== 'started' ||
      eliminatedTeams.includes(myTeam)
    ) {
      return;
    }

    try {
      setBusy(true);

      const user = auth.currentUser;

      if (!user) {
        throw new Error('You are not signed in. Please rejoin the game.');
      }

      // Each player writes only to their own answer document.
      await setDoc(
        doc(db, 'rooms', roomCode, 'answers', user.uid),
        {
          uid: user.uid,
          teamId: myTeam,
          challengeIndex: currentIndex,
          answerIndex,
          updatedAt: serverTimestamp()
        }
      );

    } catch (error) {
      alert('Could not submit your answer: ' + error.message);
    } finally {
      setBusy(false);
    }
  }

  async function revealAnswer() {
    if (role !== 'teacher') return;

    const updatedRevealedLevels = [
      ...new Set([...revealedLevels, currentIndex])
    ];

    await updateGame({
      answerRevealed: true,
      revealedLevels: updatedRevealedLevels
    });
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

    await updateGame({
      ...(levelId < 4
        ? { unlockedLevel: Math.max(unlockedLevel, levelId + 1) }
        : {}),
      answerRevealed: false
    });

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
    setSubmittedAnswers([]);
    setPlayerChallengeIndex(0);
    setIslandView('map');
    setScreen('home');
  }

  useEffect(() => {
    if (previewMode) return;

    if (!roomCode || !['lobby', 'island'].includes(screen)) return;

    const roomRef = doc(db, 'rooms', roomCode);
    const playersRef = collection(db, 'rooms', roomCode, 'players');
    const answersRef = collection(db, 'rooms', roomCode, 'answers');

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

    const unsubscribeAnswers = onSnapshot(
      answersRef,
      snapshot => {
        const list = snapshot.docs.map(item => item.data());
        setSubmittedAnswers(list);
      },
      error => alert('Could not load submitted answers: ' + error.message)
    );

    return () => {
      unsubscribeRoom();
      unsubscribePlayers();
      unsubscribeAnswers();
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

            <h3 className="players-title">
              SURVIVORS ({players.length}/4)
            </h3>

            <p className="muted">
              {players.length < 4
                ? `Waiting for ${4 - players.length} more teams...`
                : 'All four teams have arrived!'}
            </p>

            {TEAMS.map(team => {
              const members = players.filter(
                player => player.teamId === team.id
              );

              return (
                <div className="team-card" key={team.id}>
                  <h3>{team.symbol} {team.name} ({members.length}/1)</h3>

                  {members.map(player => (
                    <div className="player" key={player.uid}>
                      ✦ {player.name}
                    </div>
                  ))}
                </div>
              );
            })}

            {role === 'teacher' && (
              <button
                className="wood-button"
                onClick={startGame}
                disabled={busy || players.length !== 4}
              >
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
              <p className="muted">
                ✨ TEACHER PREVIEW MODE — TEST GAME ONLY
              </p>
            )}

            <p className="menu-intro">
              {roomData.status === 'finished'
                ? 'THE EXPEDITION IS COMPLETE'
                : 'THE EXPEDITION HAS BEGUN'}
            </p>

            <h2 className="screen-title">
              {roomData.status === 'finished'
                ? 'THE SURVIVORS'
                : 'WELCOME TO THE ISLAND'}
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
                            {isUnlocked
                              ? level.subtitle
                              : 'Complete the previous level to unlock'}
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
                <div className="team-card challenge-title-card">
                  <p className="menu-intro">
                    LEVEL {currentChallenge.level} OF 4
                  </p>

                  <div className="player challenge-title-box">
                    <h2>{currentChallenge.title}</h2>
                  </div>

                  <p>{currentChallenge.description}</p>
                </div>

                <div className="team-card question-card">
                  <h3>⚔️ THE CHALLENGE</h3>

                  <div className="player question-box">
                    <p>{currentChallenge.question}</p>
                  </div>

                  {currentChallenge.options.map((option, index) => {
                    const selectedAnswer = mySubmittedAnswer?.answerIndex;
                    const isSelected = selectedAnswer === index;

                    return (
                      <button
                        type="button"
                        className={`player answer-option ${isSelected ? 'selected-answer' : ''}`}
                        key={index}
                        onClick={() => selectAnswer(index)}
                        disabled={
                          role !== 'player' ||
                          isCurrentLevelRevealed ||
                          busy ||
                          eliminatedTeams.includes(myTeam)
                        }
                        style={{
                          width: '100%',
                          cursor:
                            role === 'player' && !isCurrentLevelRevealed
                              ? 'pointer'
                              : 'default',
                          border: isSelected
                            ? '2px solid #d6b45b'
                            : undefined,
                          opacity: isSelected ? 1 : undefined
                        }}
                      >
                        {String.fromCharCode(65 + index)}. {option}
                        {isSelected ? ' ✓' : ''}
                      </button>
                    );
                  })}

                  {role === 'player' && !isCurrentLevelRevealed && (
                    <p className="muted">
                      {mySubmittedAnswer
                        ? 'Your answer has been submitted. You can still change it.'
                        : 'Choose your team’s answer. You can change it before the reveal.'}
                    </p>
                  )}

                  {isCurrentLevelRevealed && (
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
                        disabled={busy || isCurrentLevelRevealed}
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
                      <h3>📋 LIVE TEAM ANSWERS</h3>

                      {TEAMS.map(team => {
                        const teamSubmission = submittedAnswers.find(
                          answer =>
                            answer.teamId === team.id &&
                            answer.challengeIndex === currentIndex
                        );

                        const selectedAnswer = teamSubmission?.answerIndex;

                        return (
                          <div className="player" key={team.id}>
                            {team.symbol} {team.name}:{' '}
                            {selectedAnswer === undefined
                              ? 'Waiting for answer...'
                              : `Selected ${String.fromCharCode(65 + selectedAnswer)}`}
                          </div>
                        );
                      })}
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
              <button
                className="wood-button back-button"
                onClick={finishGame}
              >
                FINISH GAME
              </button>
            )}

            {previewMode && (
              <button
                className="wood-button back-button"
                onClick={exitPreview}
              >
                EXIT PREVIEW
              </button>
            )}

            {!previewMode &&
              roomData.status === 'finished' &&
              role === 'teacher' && (
                <button
                  className="wood-button"
                  onClick={() => setScreen('home')}
                >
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



