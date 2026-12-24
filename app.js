import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, addDoc, getDocs, query, orderBy, serverTimestamp, deleteDoc } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig, OWNER_EMAIL } from './firebase-config.js';

const configured = firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY' && firebaseConfig.projectId !== 'YOUR_PROJECT_ID';
const app = configured ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });
const $ = (selector, root = document) => root.querySelector(selector);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let currentUser = null;
let currentProfile = null;

function notice(message) {
  let box = $('#app-notice');
  if (!box) { box = document.createElement('div'); box.id = 'app-notice'; box.className = 'app-notice'; document.body.append(box); }
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => box.classList.remove('show'), 4200);
}

function validateImageUrl(rawValue, required = false) {
  const value = String(rawValue || '').trim();
  if (!value) {
    if (required) throw new Error('يرجى إدخال رابط الصورة أولاً');
    return null;
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error('رابط الصورة غير صالح، يجب أن يبدأ بـ https:// أو http://');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('رابط الصورة يجب أن يبدأ بـ https:// أو http://');
  }
  return parsed.href;
}

function setupUrlButtons() {
  document.querySelectorAll('[data-url-apply]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.urlApply);
      const preview = document.getElementById(btn.dataset.preview);
      try {
        const cleanUrl = validateImageUrl(input?.value, true);
        input.value = cleanUrl;
        if (preview) {
          preview.onload = () => {
            preview.hidden = false;
            notice('تم التحقق من رابط الصورة ومعاينتها بنجاح');
          };
          preview.onerror = () => {
            preview.hidden = true;
            notice('تعذر تحميل الصورة من هذا الرابط، تأكد أنه رابط مباشر لصورة');
          };
          preview.src = cleanUrl;
        }
      } catch (error) {
        if (preview) preview.hidden = true;
        notice(error.message);
      }
    });
  });
}

function showAuth() {
  $('#auth-dialog')?.classList.add('visible');
  $('#auth-dialog')?.setAttribute('aria-hidden', 'false');
}
function hideAuth() {
  $('#auth-dialog')?.classList.remove('visible');
  $('#auth-dialog')?.setAttribute('aria-hidden', 'true');
}

async function signIn() {
  if (!auth) return notice('أكمل إعداد Firebase أولاً في ملف firebase-config.js');
  try { await signInWithPopup(auth, provider); hideAuth(); }
  catch (error) { notice('تعذر تسجيل الدخول: ' + error.message); }
}

async function signOut() {
  if (auth) await firebaseSignOut(auth);
  location.href = 'index.html';
}

async function ensureProfile(user) {
  const ref = doc(db, 'profiles', user.uid);
  const snapshot = await getDoc(ref);
  const owner = (user.email || '').toLowerCase() === OWNER_EMAIL.toLowerCase();
  if (!snapshot.exists()) {
    await setDoc(ref, {
      uid: user.uid,
      email: user.email || '',
      display_name: user.displayName || '',
      avatar_url: user.photoURL || '',
      role: owner ? 'owner' : 'member',
      is_banned: false,
      created_at: serverTimestamp()
    });
  } else if (owner && snapshot.data().role !== 'owner') {
    await updateDoc(ref, { role: 'owner' });
  }
  return (await getDoc(ref)).data();
}

function renderAccount() {
  const slot = $('#account-slot');
  if (!slot) return;
  if (!currentUser) {
    slot.innerHTML = '<button class="account-button" id="login-button">تسجيل الدخول</button>';
    $('#login-button').addEventListener('click', showAuth);
    return;
  }
  const role = currentProfile?.role || 'member';
  const roleName = role === 'owner' ? 'OWNER' : role === 'admin' ? 'ADMIN' : 'MEMBER';
  slot.innerHTML = `<div class="account-menu"><span>${escapeHTML(currentProfile?.display_name || currentUser.email)}</span><b>${roleName}</b>${['owner','admin'].includes(role) ? '<a href="dashboard.html">لوحة التحكم</a>' : ''}<button id="logout-button">خروج</button></div>`;
  $('#logout-button').addEventListener('click', signOut);
}

async function loadPublicContent() {
  if (!db || currentProfile?.is_banned) return;
  try {
    const [newsSnapshot, gallerySnapshot] = await Promise.all([
      getDocs(query(collection(db, 'news'), orderBy('created_at', 'desc'))),
      getDocs(query(collection(db, 'gallery_items'), orderBy('created_at', 'desc')))
    ]);
    const news = newsSnapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    const gallery = gallerySnapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    const newsSection = $('#news');
    if (newsSection) {
      newsSection.innerHTML = `<div class="section-heading"><div><span class="kicker">ابقَ في قلب الحدث</span><h2>آخر الأخبار والتحديثات</h2><p>كل جديد في عالم WAR CITY</p></div></div><div class="news-grid">${news.map(item => `<article class="news-card dynamic-card" style="${item.image_url ? `background-image:linear-gradient(0deg,rgba(5,8,13,.98),rgba(5,8,13,.12)),url('${escapeHTML(item.image_url)}')` : ''}"><div><small>${item.created_at?.toDate ? item.created_at.toDate().toLocaleDateString('ar-EG') : ''}</small><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.body)}</p></div></article>`).join('')}</div>`;
    }
    const gallerySlot = $('.gallery');
    if (gallerySlot) gallerySlot.innerHTML = gallery.map((item, index) => `<div class="shot dynamic-shot" style="background-image:linear-gradient(0deg,#080b11bd,transparent 55%),url('${escapeHTML(item.image_url)}')"><span>${escapeHTML(item.title || `WAR CITY / ${String(index + 1).padStart(2,'0')}`)}</span></div>`).join('');
  } catch (error) { notice('تعذر تحميل المحتوى: ' + error.message); }
}

async function initializeSite() {
  if (!db) { renderAccount(); return notice('أكمل إعداد Firebase أولاً في ملف firebase-config.js'); }
  const newsLink = $('.nav a[href="#news"]');
  if (newsLink && !$('#news')) {
    const section = document.createElement('section');
    section.className = 'section'; section.id = 'news';
    section.innerHTML = '<div class="section-heading"><div><span class="kicker">ابقَ في قلب الحدث</span><h2>آخر الأخبار والتحديثات</h2><p>الأخبار الجديدة ستظهر هنا</p></div></div><div class="news-grid"></div>';
    $('#features')?.after(section);
  }
  onAuthStateChanged(auth, async user => {
    currentUser = user;
    currentProfile = user ? await ensureProfile(user).catch(error => { notice('تعذر تحميل الحساب: ' + error.message); return null; }) : null;
    if (currentProfile?.is_banned) {
      await firebaseSignOut(auth);
      currentUser = null;
      currentProfile = null;
      notice('هذا الحساب محظور من دخول WAR CITY.');
    }
    renderAccount();
    await loadPublicContent();
  });
}

async function initializeDashboard() {
  if (!db) return notice('أكمل إعداد Firebase أولاً في ملف firebase-config.js');
  setupUrlButtons();
  onAuthStateChanged(auth, async user => {
    if (!user) { location.href = 'index.html'; return; }
    currentUser = user;
    currentProfile = await ensureProfile(user).catch(() => null);
    if (!currentProfile || currentProfile.is_banned || !['owner','admin'].includes(currentProfile.role)) { location.href = 'index.html'; return; }
    $('#dashboard-name').textContent = currentProfile.display_name || currentUser.email;
    $('#dashboard-role').textContent = currentProfile.role === 'owner' ? 'لوحة تحكم المالك OWNER' : 'لوحة تحكم الإدارة ADMIN';
    $('#owner-tools').hidden = currentProfile.role !== 'owner';
    await refreshDashboard();
    $('#dashboard-logout').onclick = signOut;
    $('#news-form').onsubmit = publishNews;
    $('#gallery-form').onsubmit = publishGallery;
  });
}

async function refreshDashboard() {
  const isOwner = currentProfile.role === 'owner';
  const [usersSnapshot, newsSnapshot, gallerySnapshot] = await Promise.all([
    getDocs(query(collection(db, 'profiles'), orderBy('created_at', 'desc'))),
    getDocs(query(collection(db, 'news'), orderBy('created_at', 'desc'))),
    getDocs(query(collection(db, 'gallery_items'), orderBy('created_at', 'desc')))
  ]);
  const users = usersSnapshot.docs.map(item => ({ id: item.id, ...item.data() }));
  const news = newsSnapshot.docs.map(item => ({ id: item.id, ...item.data() }));
  const gallery = gallerySnapshot.docs.map(item => ({ id: item.id, ...item.data() }));
  $('#users-count').textContent = users.length;
  $('#news-count').textContent = news.length;
  $('#gallery-count').textContent = gallery.length;
  $('#users-table').innerHTML = users.map(user => {
    const protectedUser = user.id === currentUser.uid || user.role === 'owner' || (!isOwner && user.role !== 'member');
    const roleControl = isOwner && user.id !== currentUser.uid && user.role !== 'owner' ? `<select data-role="${user.id}"><option value="member" ${user.role === 'member' ? 'selected' : ''}>عضو</option><option value="admin" ${user.role === 'admin' ? 'selected' : ''}>أدمن</option></select>` : `<span class="role-pill ${user.role}">${String(user.role).toUpperCase()}</span>`;
    const banControl = protectedUser ? '' : `<button class="small-action ${user.is_banned ? 'unban' : 'ban'}" data-ban="${user.id}" data-state="${user.is_banned}">${user.is_banned ? 'فك الحظر' : 'حظر'}</button>`;
    return `<tr><td><div class="user-cell"><span>${escapeHTML(user.display_name || 'مستخدم')}</span></div><small>${escapeHTML(user.email)}</small></td><td>${roleControl}</td><td>${user.is_banned ? '<span class="status-banned">محظور</span>' : '<span class="status-active">نشط</span>'}</td><td>${banControl}</td></tr>`;
  }).join('');
  $('#users-table').querySelectorAll('[data-role]').forEach(el => el.onchange = () => changeRole(el.dataset.role, el.value));
  $('#users-table').querySelectorAll('[data-ban]').forEach(el => el.onclick = () => toggleBan(el.dataset.ban, el.dataset.state !== 'true'));
  $('#news-manage-list').innerHTML = news.map(item => `<div class="manage-item"><span>${escapeHTML(item.title)}</span>${isOwner || item.created_by === currentUser.uid ? `<button data-delete-news="${item.id}">حذف</button>` : ''}</div>`).join('');
  $('#gallery-manage-list').innerHTML = gallery.map(item => `<div class="manage-item"><span>${escapeHTML(item.title)}</span>${isOwner || item.created_by === currentUser.uid ? `<button data-delete-gallery="${item.id}">حذف</button>` : ''}</div>`).join('');
  $('#news-manage-list').querySelectorAll('[data-delete-news]').forEach(el => el.onclick = () => deleteItem('news', el.dataset.deleteNews));
  $('#gallery-manage-list').querySelectorAll('[data-delete-gallery]').forEach(el => el.onclick = () => deleteItem('gallery_items', el.dataset.deleteGallery));
}

async function publishNews(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const title = String(form.get('title') || '').trim();
    const body = String(form.get('body') || '').trim();
    if (!title || !body) throw new Error('أدخل عنوان الخبر وتفاصيله');
    const imageUrl = validateImageUrl(form.get('image_url'), false);
    await addDoc(collection(db, 'news'), { title, body, image_url: imageUrl, created_by: currentUser.uid, created_at: serverTimestamp() });
    event.currentTarget.reset();
    const preview = $('#news-image-preview');
    if (preview) { preview.hidden = true; preview.removeAttribute('src'); }
    notice('تم نشر الخبر بنجاح');
    await refreshDashboard();
  } catch (error) { notice('فشل نشر الخبر: ' + error.message); }
}

async function publishGallery(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  try {
    const title = String(form.get('title') || '').trim();
    if (!title) throw new Error('أدخل اسم الصورة');
    const imageUrl = validateImageUrl(form.get('image_url'), true);
    await addDoc(collection(db, 'gallery_items'), { title, image_url: imageUrl, created_by: currentUser.uid, created_at: serverTimestamp() });
    event.currentTarget.reset();
    const preview = $('#gallery-image-preview');
    if (preview) { preview.hidden = true; preview.removeAttribute('src'); }
    notice('تم إضافة رابط الصورة للمعرض بنجاح');
    await refreshDashboard();
  } catch (error) { notice('فشل إضافة الصورة: ' + error.message); }
}

async function changeRole(id, role) {
  if (!confirm(`تأكيد تغيير رتبة الحساب إلى ${role === 'admin' ? 'أدمن' : 'عضو'}؟`)) return refreshDashboard();
  try { await updateDoc(doc(db, 'profiles', id), { role }); notice('تم تحديث رتبة الحساب'); }
  catch (error) { notice('تعذر تغيير الرتبة: ' + error.message); }
  await refreshDashboard();
}

async function toggleBan(id, banned) {
  if (!confirm(banned ? 'هل تريد حظر هذا الحساب؟' : 'هل تريد فك الحظر عن هذا الحساب؟')) return;
  try { await updateDoc(doc(db, 'profiles', id), { is_banned: banned }); notice(banned ? 'تم حظر الحساب' : 'تم فك الحظر'); }
  catch (error) { notice('تعذر تنفيذ الإجراء: ' + error.message); }
  await refreshDashboard();
}

async function deleteItem(collectionName, id) {
  if (!confirm('هل تريد حذف هذا العنصر نهائياً؟')) return;
  try {
    await deleteDoc(doc(db, collectionName, id));
    notice('تم الحذف');
  } catch (error) { notice('تعذر الحذف: ' + error.message); }
  await refreshDashboard();
}

if ($('#account-slot')) initializeSite();
if ($('#dashboard-page')) initializeDashboard();
$('#google-login')?.addEventListener('click', signIn);
$('#auth-close')?.addEventListener('click', hideAuth);
$('#auth-dialog')?.addEventListener('click', event => { if (event.target.id === 'auth-dialog') hideAuth(); });
