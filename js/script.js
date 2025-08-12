
const app = (function(){
  const API = 'https://dummyjson.com/products';
  let products = [];
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);

  
  function showToast(msg, t=2200){
    const tbox = document.getElementById('toast');
    if(!tbox) return; tbox.textContent = msg; tbox.style.display='block';
    clearTimeout(tbox._t); tbox._t = setTimeout(()=> tbox.style.display='none', t);
  }

//    api connection 
  async function apiGet(q=''){
    try{
      const url = q ? `${API}/search?q=${encodeURIComponent(q)}` : `${API}?limit=50`;
      const res = await fetch(url); const data = await res.json();
      products = data.products || [];
      return products;
    }catch(e){ console.error(e); showToast('Failed to fetch'); return [];}
  }

  async function apiPost(payload){
    try{
      const res = await fetch(`${API}/add`, {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)
      });
      const data = await res.json();
      showToast('Product created (POST) id:' + (data.id||'—'));
      return data;
    }catch(e){ console.error(e); showToast('POST failed'); }
  }

  async function apiPut(id, payload){
    try{
      const res = await fetch(`${API}/${id}`, {
        method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)
      });
      const data = await res.json();
      showToast('Product updated (PUT)');
      return data;
    }catch(e){ console.error(e); showToast('PUT failed'); }
  }

  async function apiPatch(id, payload){
    try{
      const res = await fetch(`${API}/${id}`, {
        method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)
      });
      const data = await res.json();
      showToast('Patched (PATCH)');
      return data;
    }catch(e){ console.error(e); showToast('PATCH failed'); }
  }

  async function apiDelete(id){
    try{
      const res = await fetch(`${API}/${id}`, { method:'DELETE' });
      const data = await res.json();
      showToast('Deleted id:' + (data.id||id));
      return data;
    }catch(e){ console.error(e); showToast('DELETE failed'); }
  }

 
//   cart system 
  function getCart(){ return JSON.parse(localStorage.getItem('eshop_cart')||'[]'); }
  function addToCart(item){ const c = getCart(); c.push(item); localStorage.setItem('eshop_cart', JSON.stringify(c)); updateCart(); }
  function updateCart(){ const els = $$('#cartCount,#cartCount2,#cartCount3'); els.forEach(el=>el && (el.textContent = getCart().length)); }

  
  function renderGrid(list){
    const grid = $('#productGrid');
    if(!grid) return;
    grid.innerHTML = '';
    list.forEach(p=>{
      const card = document.createElement('div'); card.className='card';
      card.innerHTML = `
        <div class="thumb"><img src="${p.thumbnail || (p.images && p.images[0]) || 'https://dummyimage.com/600x400/ddd/333&text=No+Image'}" alt="${escapeHtml(p.title)}" /></div>
        <div class="title">${escapeHtml(p.title)}</div>
        <div class="desc">${escapeHtml((p.description||'').slice(0,80))}...</div>
        <div class="price">$${p.price}</div>
        <div class="actions">
          <button class="add">Add</button>
          <button class="btn ghost view" data-id="${p.id}">View</button>
        </div>
      `;
      card.querySelector('.add').addEventListener('click', ()=>{ addToCart({id:p.id,title:p.title,price:p.price,thumb:p.thumbnail}); showToast('Added to cart'); });
      grid.appendChild(card);
    });
  }

  function renderSlider(featured){
    const root = document.getElementById('slider'); if(!root) return;
    root.innerHTML = '';
    featured.slice(0,5).forEach((p, i)=>{
      const s = document.createElement('div'); s.className='slide' + (i===0? ' active':'');
      s.innerHTML = `<img src="${p.thumbnail||p.images[0]}" alt="${escapeHtml(p.title)}"><div><h4>${escapeHtml(p.title)}</h4><p class="muted">${escapeHtml((p.description||'').slice(0,80))}...</p></div>`;
      root.appendChild(s);
    });


    // autoplay
    let idx = 0; const slides = root.querySelectorAll('.slide');
    if(!slides.length) return;
    setInterval(()=>{
      slides[idx].classList.remove('active');
      idx = (idx+1) % slides.length;
      slides[idx].classList.add('active');
    }, 3600);
  }

  function renderManageList(list){
    const cont = document.getElementById('manageList'); if(!cont) return;
    cont.innerHTML = '';
    list.forEach(p=>{
      const el = document.createElement('div'); el.className='manage-item';
      el.innerHTML = `<img src="${p.thumbnail||p.images[0]}" alt="${escapeHtml(p.title)}"><div style="flex:1"><strong>${escapeHtml(p.title)}</strong><div class="muted">$${p.price} • ${escapeHtml(p.category||'')}</div></div>
        <div style="display:flex;gap:8px"><button class="btn edit" data-id="${p.id}">Edit</button><button class="btn ghost del" data-id="${p.id}">Delete</button></div>`;
      cont.appendChild(el);
    });

    // delegation
    cont.addEventListener('click', async (e)=>{
      const id = e.target.getAttribute('data-id');
      if(!id) return;
      if(e.target.classList.contains('edit')){
        const prod = products.find(x=>x.id==id);
        openEditModal(prod);
      } else if(e.target.classList.contains('del')){
        if(confirm('Delete product id '+id+'?')) {
          await apiDelete(id);
          // refresh list
          const newList = await apiGet();
          renderManageList(newList);
        }
      }
    }, {once:false});
  }

  /* Helpers */
  function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  /* Page inits */
  async function initIndex(){
    wireHeader();
    updateCart();
    products = await apiGet();
    renderGrid(products);
    // slider: top price
    const featured = [...products].sort((a,b)=>b.price-a.price).slice(0,6);
    renderSlider(featured);
    // categories
    populateCategories(products);
    // updates
    const updates = products.slice(0,3).map(p=>p.title).join(' • ');
    const el = document.getElementById('updates'); if(el) el.textContent = 'Updates: ' + (updates || '—');
    // search
    const search = document.getElementById('globalSearch');
    if(search) search.addEventListener('input', async (e)=>{
      const q = e.target.value.trim();
      const list = q.length>1 ? await apiGet(q) : await apiGet();
      renderGrid(list);
    });
    // sort & category filter
    document.getElementById('sort')?.addEventListener('change', (e)=>{ sortAndRender(e.target.value); });
    document.getElementById('categoryFilter')?.addEventListener('change', (e)=>{ filterByCategory(e.target.value); });
  }

  async function initUpload(){
    wireHeader();
    updateCart();
    const form = document.getElementById('uploadForm');
    if(!form) return;
    form.addEventListener('submit', async (ev)=>{
      ev.preventDefault();
      const fd = new FormData(form);
      const payload = {
        title: fd.get('title'),
        price: Number(fd.get('price')),
        category: fd.get('category'),
        description: fd.get('description'),
        thumbnail: fd.get('thumbnail')
      };
      const res = await apiPost(payload);
      if(res && res.id) location.href = 'index.html';
    });
  }

  async function initManage(){
    wireHeader();
    updateCart();
    products = await apiGet();
    renderManageList(products);

    // modal handlers
    const modal = document.getElementById('modal');
    const form = document.getElementById('editForm');
    const closeBtn = document.getElementById('closeModal');
    const patchBtn = document.getElementById('patchBtn');

    closeBtn?.addEventListener('click', ()=>{ if(modal) modal.setAttribute('aria-hidden','true'); });

    form?.addEventListener('submit', async (ev)=>{
      ev.preventDefault();
      const id = form.id.value;
      const payload = { title: form.title.value, price: Number(form.price.value), category: form.category.value, description: form.description.value };
      await apiPut(id, payload);
      modal.setAttribute('aria-hidden','true');
      products = await apiGet();
      renderManageList(products);
    });

    patchBtn?.addEventListener('click', async ()=>{
      const id = form.id.value;
      const price = Number(form.price.value);
      await apiPatch(id, { price });
      modal.setAttribute('aria-hidden','true');
      products = await apiGet();
      renderManageList(products);
    });
  }

  function openEditModal(product){
    const modal = document.getElementById('modal'); const form = document.getElementById('editForm');
    if(!modal || !form) return;
    form.id.value = product.id;
    form.title.value = product.title;
    form.price.value = product.price;
    form.category.value = product.category || '';
    form.description.value = product.description || '';
    modal.setAttribute('aria-hidden','false');
  }

  /* Utility UI */
  function sortAndRender(mode){
    if(!products) return;
    const copy = [...products];
    if(mode === 'asc') copy.sort((a,b)=>a.price - b.price);
    else if(mode === 'desc') copy.sort((a,b)=>b.price - a.price);
    renderGrid(copy);
  }
  function filterByCategory(cat){
    if(!cat) return renderGrid(products);
    renderGrid(products.filter(p=>p.category === cat));
  }
  function populateCategories(list){
    const sel = document.getElementById('categoryFilter');
    if(!sel) return;
    const cats = [...new Set(list.map(p=>p.category).filter(Boolean))];
    sel.innerHTML = '<option value=\"\">All categories</option>' + cats.map(c=>`<option value="${c}">${c}</option>`).join('');
  }

  /* Header wiring (theme, hamburger, cart) */
  function wireHeader(){
    // theme toggle
    const tgl = document.getElementById('themeToggle');
    tgl?.addEventListener('click', ()=>{
      document.documentElement.classList.toggle('dark-mode');
      if(document.documentElement.classList.contains('dark-mode')) {
        tgl.textContent = '🌞';
        applyDarkTheme();
      } else { tgl.textContent = '🌙'; applyLightTheme(); }
    });
    // hamburger
    const hamb = document.getElementById('hamb');
    hamb?.addEventListener('click', ()=>{ const nav = document.getElementById('nav'); if(nav) nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex'; });
    const hamb2 = document.getElementById('hamb2'); hamb2?.addEventListener('click', ()=>{ const nav = document.getElementById('nav'); if(nav) nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex'; });
    const hamb3 = document.getElementById('hamb3'); hamb3?.addEventListener('click', ()=>{ const nav = document.getElementById('nav'); if(nav) nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex'; });
    updateCart();
  }

  function applyDarkTheme(){
    document.documentElement.style.setProperty('--bg','#07112a');
    document.documentElement.style.setProperty('--panel','#0b1220');
    document.documentElement.style.setProperty('--muted','#9fb0c8');
    document.documentElement.style.setProperty('--text','#e6eef6');
    document.documentElement.style.setProperty('--accent','#ff8b4b');
    document.documentElement.style.setProperty('--card-shadow','0 10px 40px rgba(2,6,23,0.6)');
  }
  function applyLightTheme(){
    document.documentElement.style.removeProperty('--bg');
    document.documentElement.style.removeProperty('--panel');
    document.documentElement.style.removeProperty('--muted');
    document.documentElement.style.removeProperty('--text');
    document.documentElement.style.removeProperty('--accent');
    document.documentElement.style.removeProperty('--card-shadow');
  }


  return {
    initIndex,
    initUpload,
    initManage
  };
})();
