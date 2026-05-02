(() => {
  const $time = document.getElementById('currentTime');
  const $date = document.getElementById('currentDate');
  const $input = document.getElementById('alarmInput');
  const $setBtn = document.getElementById('setBtn');
  const $clearBtn = document.getElementById('clearBtn');
  const $status = document.getElementById('statusText');
  const $stopBtn = document.getElementById('stopBtn');

  let alarmTime = null; // "HH:MM:SS"
  let alarmAtMs = null; // 次に鳴るべき絶対時刻 (ms)
  let isRinging = false;
  let audioCtx = null;
  let beepTimer = null;

  const pad = (n) => String(n).padStart(2, '0');

  const fmtTime = (d) =>
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

  const fmtDate = (d) => {
    const days = ['日', '月', '火', '水', '木', '金', '土'];
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} (${days[d.getDay()]})`;
  };

  const nextAlarmMs = (hh, mm, ss, from = new Date()) => {
    const target = new Date(from);
    target.setHours(hh, mm, ss, 0);
    if (target.getTime() <= from.getTime()) target.setDate(target.getDate() + 1);
    return target.getTime();
  };

  const tick = () => {
    const now = new Date();
    $time.textContent = fmtTime(now);
    $date.textContent = fmtDate(now);

    if (alarmAtMs && !isRinging && now.getTime() >= alarmAtMs) {
      startRinging();
    }
  };

  const ensureAudio = () => {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  };

  const beep = () => {
    const ctx = ensureAudio();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  };

  const startRinging = () => {
    isRinging = true;
    $status.textContent = '⏰ アラーム鳴動中';
    $status.classList.remove('is-active');
    $status.classList.add('is-ringing');
    $stopBtn.classList.remove('hidden');
    beep();
    beepTimer = setInterval(beep, 700);
  };

  const stopRinging = () => {
    isRinging = false;
    clearInterval(beepTimer);
    beepTimer = null;
    $stopBtn.classList.add('hidden');
    $status.classList.remove('is-ringing');
    if (alarmTime) {
      $status.textContent = `セット中: ${alarmTime}`;
      $status.classList.add('is-active');
    } else {
      $status.textContent = 'アラーム未設定';
    }
  };

  const setAlarm = () => {
    const v = $input.value;
    if (!v) {
      $status.textContent = '時刻を入力してね';
      return;
    }
    const parts = v.split(':');
    const hh = pad(parts[0] ?? '00');
    const mm = pad(parts[1] ?? '00');
    const ss = pad(parts[2] ?? '00');
    alarmTime = `${hh}:${mm}:${ss}`;
    alarmAtMs = nextAlarmMs(Number(hh), Number(mm), Number(ss));
    $status.textContent = `セット中: ${alarmTime}`;
    $status.classList.add('is-active');
    $clearBtn.disabled = false;
    ensureAudio(); // ユーザー操作のうちにAudioContextを起こしておく
  };

  const clearAlarm = () => {
    alarmTime = null;
    alarmAtMs = null;
    if (isRinging) stopRinging();
    $status.textContent = 'アラーム未設定';
    $status.classList.remove('is-active');
    $clearBtn.disabled = true;
  };

  $setBtn.addEventListener('click', setAlarm);
  $clearBtn.addEventListener('click', clearAlarm);
  $stopBtn.addEventListener('click', stopRinging);

  tick();
  setInterval(tick, 1000);
})();
