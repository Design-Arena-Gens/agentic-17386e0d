"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "./globals.css";

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateEquation(difficulty) {
  // difficulty: 1..10
  const operations = ["+", "-", "?", "?"];
  const op = operations[randomInt(0, Math.min(operations.length - 1, Math.floor(difficulty / 3) + 1))];

  let a = 0, b = 0, answer = 0;
  if (op === "+") {
    a = randomInt(1, 9 + difficulty * 2);
    b = randomInt(1, 9 + difficulty * 2);
    answer = a + b;
  } else if (op === "-") {
    a = randomInt(1, 9 + difficulty * 2);
    b = randomInt(1, a);
    answer = a - b;
  } else if (op === "?") {
    a = randomInt(2, Math.min(12, 3 + difficulty));
    b = randomInt(2, Math.min(12, 3 + difficulty));
    answer = a * b;
  } else {
    // division with integer result
    b = randomInt(2, Math.min(12, 3 + difficulty));
    answer = randomInt(2, Math.min(12, 3 + difficulty));
    a = b * answer;
  }
  return { a, b, op, answer };
}

export default function Page() {
  const [state, setState] = useState("idle"); // idle | playing | ended
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [input, setInput] = useState("");
  const [equation, setEquation] = useState(() => generateEquation(1));
  const [difficulty, setDifficulty] = useState(1);
  const inputRef = useRef(null);
  const tickRef = useRef(null);

  useEffect(() => {
    const saved = Number(localStorage.getItem("best-score") || 0);
    setBest(saved);
  }, []);

  useEffect(() => {
    if (state !== "playing") return;
    tickRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(tickRef.current);
          setState("ended");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(tickRef.current);
  }, [state]);

  useEffect(() => {
    if (state === "playing" && inputRef.current) {
      inputRef.current.focus();
    }
  }, [state, equation]);

  useEffect(() => {
    if (state === "ended") {
      if (score > best) {
        setBest(score);
        localStorage.setItem("best-score", String(score));
      }
    }
  }, [state, score, best]);

  const progress = useMemo(() => Math.max(0, Math.min(100, (secondsLeft / 60) * 100)), [secondsLeft]);

  function startGame() {
    setScore(0);
    setStreak(0);
    setSecondsLeft(60);
    setDifficulty(1);
    setEquation(generateEquation(1));
    setInput("");
    setState("playing");
  }

  function submitAnswer() {
    if (state !== "playing") return;
    const val = Number(input.trim());
    setInput("");
    if (Number.isNaN(val)) return;

    if (val === equation.answer) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      const base = 10;
      const bonus = Math.floor(nextStreak / 5) * 10; // streak bonuses
      setScore((s) => s + base + bonus);

      const nextDifficulty = Math.min(10, difficulty + (nextStreak % 3 === 0 ? 1 : 0));
      setDifficulty(nextDifficulty);
      setEquation(generateEquation(nextDifficulty));
    } else {
      setStreak(0);
      setScore((s) => Math.max(0, s - 5));
      setDifficulty(Math.max(1, difficulty - 1));
    }
  }

  function skipQuestion() {
    if (state !== "playing") return;
    setSecondsLeft((s) => Math.max(0, s - 3));
    setStreak(0);
    setDifficulty(Math.max(1, difficulty - 1));
    setEquation(generateEquation(difficulty));
    setInput("");
  }

  return (
    <div className="container">
      <main className="card" style={{ marginTop: 16 }}>
        <div className="h1">Math Sprint</div>
        <div className="sub">Beat the clock. Keep your streak.</div>

        <div className="timer" aria-label="time remaining">
          <div style={{ width: `${progress}%` }} />
        </div>

        <div className="statbar" role="status" aria-live="polite">
          <div className="stat">?? {secondsLeft}s</div>
          <div className="stat">? {score}</div>
          <div className="stat">?? {streak}</div>
        </div>

        {state === "idle" && (
          <>
            <p style={{ textAlign: "center", color: "#334155", margin: 8 }}>
              Solve as many equations as you can in 60 seconds.
            </p>
            <div className="row">
              <button className="btn" onClick={startGame}>Start</button>
            </div>
          </>
        )}

        {state === "playing" && (
          <>
            <div className="equation" aria-live="polite">
              {equation.a} {equation.op} {equation.b} = ?
            </div>
            <input
              ref={inputRef}
              className="input"
              inputMode="numeric"
              pattern="[0-9-]*"
              placeholder="Your answer"
              value={input}
              onChange={(e) => setInput(e.target.value.replace(/[^0-9-]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitAnswer();
              }}
              aria-label="answer"
            />
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn" onClick={submitAnswer}>Submit</button>
              <button className="btn secondary warn" onClick={skipQuestion}>Skip -3s</button>
            </div>
          </>
        )}

        {state === "ended" && (
          <>
            <div className="equation">Score: {score}</div>
            <p className="sub">Best: {best}</p>
            <div className="row">
              <button className="btn" onClick={startGame}>Play Again</button>
            </div>
          </>
        )}

        <div className="footer">PWA-like mobile layout ? Works offline after load</div>
      </main>
    </div>
  );
}
