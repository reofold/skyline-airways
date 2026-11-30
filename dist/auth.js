import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://kltwtgqbaprajuxsnfus.supabase.co',
  'sb_publishable_18cKXhI0q9ZsYGYFgqc0IA_EP95i3UD'
);
let session = null;
let saveTimer = null;
let cloudReady = false;

function notice(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(window.skylineToastTimer);
  window.skylineToastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
}

function accountArea() { return document.querySelector('#account'); }

function updateAccountUi() {
  const area = accountArea();
  if (!area) return;
  if (session?.user) {
    area.innerHTML = `<button type="button" class="cloud-status signed-in" title="클라우드 저장 사용 중">☁ ${session.user.email}</button><button type="button" id="sign-out">로그아웃</button>`;
    area.querySelector('#sign-out').addEventListener('click', async () => {
      await supabase.auth.signOut();
      session = null;
      updateAccountUi();
      notice('로그아웃했습니다. 이 기기의 로컬 저장으로 계속 플레이할 수 있습니다.');
    });
  } else {
    area.innerHTML = '<button type="button" id="sign-in">로그인 · 저장</button>';
    area.querySelector('#sign-in').addEventListener('click', openLogin);
  }
}

function closeLogin() {
  const dialog = document.querySelector('#modal');
  if (dialog?.open) dialog.close();
}

function openLogin() {
  const dialog = document.querySelector('#modal');
  const content = document.querySelector('#modal-content');
  if (!dialog || !content) return;
  content.innerHTML = `<div class="modal-inner"><div class="modal-top"><h2>클라우드 저장</h2><button class="close" type="button" aria-label="닫기">×</button></div><p>이메일로 로그인 링크를 보내드립니다. 로그인하면 어느 기기에서든 같은 항공사를 이어서 경영할 수 있습니다.</p><div class="field"><label for="login-email">이메일 주소</label><input id="login-email" type="email" autocomplete="email" placeholder="you@example.com" required></div><p class="welcome">기존 클라우드 저장이 있으면 그 기록을 불러옵니다. 처음 로그인하는 경우 현재 이 기기의 진행 상황을 저장합니다.</p><div class="modal-actions"><button type="button" class="subtle" id="cancel-login">취소</button><button type="button" class="primary" id="send-login">로그인 링크 보내기 →</button></div></div>`;
  content.querySelector('.close').addEventListener('click', closeLogin);
  content.querySelector('#cancel-login').addEventListener('click', closeLogin);
  content.querySelector('#send-login').addEventListener('click', sendLoginLink);
  dialog.showModal();
  content.querySelector('#login-email').focus();
}

async function sendLoginLink() {
  const email = document.querySelector('#login-email')?.value.trim();
  if (!email) { notice('이메일 주소를 입력해 주세요.'); return; }
  const button = document.querySelector('#send-login');
  button.disabled = true;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin }
  });
  button.disabled = false;
  if (error) { notice(`로그인 링크를 보내지 못했습니다: ${error.message}`); return; }
  closeLogin();
  notice('로그인 링크를 보냈습니다. 이메일에서 링크를 열어 주세요.');
}

async function loadCloudSave() {
  if (!session?.user) return false;
  const { data, error } = await supabase
    .from('game_saves')
    .select('game_state')
    .eq('user_id', session.user.id)
    .maybeSingle();
  if (error) { console.warn('Cloud save load failed', error); return false; }
  if (data?.game_state?.version === 1) {
    localStorage.setItem('skyline-v1', JSON.stringify(data.game_state));
    return true;
  }
  return false;
}

async function writeCloudSave(value) {
  if (!session?.user || !cloudReady) return;
  let gameState;
  try { gameState = JSON.parse(value); } catch { return; }
  const { error } = await supabase.from('game_saves').upsert({
    user_id: session.user.id,
    game_state: gameState,
    schema_version: 1
  });
  if (error) console.warn('Cloud save failed', error);
}

function installSaveBridge() {
  const nativeSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    nativeSetItem.call(this, key, value);
    if (this !== localStorage || key !== 'skyline-v1' || !session?.user || !cloudReady) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => writeCloudSave(value), 450);
  };
}

async function boot() {
  const { data: { session: existingSession } } = await supabase.auth.getSession();
  session = existingSession;
  if (session) await loadCloudSave();
  cloudReady = true;
  installSaveBridge();
  updateAccountUi();
  const game = document.createElement('script');
  game.src = 'game.js';
  document.body.append(game);
}

supabase.auth.onAuthStateChange((_event, nextSession) => {
  session = nextSession;
  updateAccountUi();
});

boot();
