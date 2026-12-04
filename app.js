const DB_NAME="sonia-product-finder", DB_VERSION=2, PRODUCTS="products", COMBOS="combos";
const API_URL="https://qbaqsapfowevrssnlqti.supabase.co/functions/v1/sonia-api";
const API_KEY="sb_publishable_FIdUHXHgcfePFWgDhKiJHA_nflP1e8k";
const SESSION_KEY="sonia_cloud_session", USER_KEY="sonia_cloud_user";
let cloudToken=localStorage.getItem(SESSION_KEY)||"", currentUser=JSON.parse(localStorage.getItem(USER_KEY)||"null");
const starter=[
 {codigo:"SON001",nombre:"Ventilador 3 en 1",precio_regular:149,tipo_oferta:"Precio especial",precio_oferta:119},
 {codigo:"SON002",nombre:"Sombrilla plegable con protección UV",precio_regular:30,tipo_oferta:"Descuento fijo",precio_oferta:20},
 {codigo:"SON003",nombre:"Ventilador de escritorio recargable",precio_regular:35,tipo_oferta:"Precio especial",precio_oferta:22},
 {codigo:"SON004",nombre:"Bebedero portátil para mascotas",precio_regular:35,tipo_oferta:"Precio especial",precio_oferta:25},
 {codigo:"SON005",nombre:"Mini ventilador recargable Kawaii",precio_regular:20,tipo_oferta:"Precio especial",precio_oferta:14}
];
let db, products=[], combos=[], isAdmin=currentUser?.role==="admin";
const $=id=>document.getElementById(id);
function toast(message){const el=$("toast");el.textContent=message;el.style.display="block";clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display="none",3000)}
async function api(action,payload={},auth=true){if(!navigator.onLine)throw Error("No hay conexión a internet.");const headers={"Content-Type":"application/json","apikey":API_KEY};if(auth&&cloudToken)headers["x-sonia-session"]=cloudToken;const response=await fetch(API_URL,{method:"POST",headers,body:JSON.stringify({action,...payload})});let data={};try{data=await response.json()}catch{}if(!response.ok)throw Error(data.error||`Error de servidor (${response.status})`);return data}
function saveSession(data){cloudToken=data.token;currentUser=data.user;localStorage.setItem(SESSION_KEY,cloudToken);localStorage.setItem(USER_KEY,JSON.stringify(currentUser));isAdmin=currentUser.role==="admin"}
function clearSession(){cloudToken="";currentUser=null;isAdmin=false;localStorage.removeItem(SESSION_KEY);localStorage.removeItem(USER_KEY)}
window.clearStore = function(store){return new Promise((resolve,reject)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error("No se pudo limpiar el catálogo local."))})}
async function syncFromCloud(){const data=await api("catalog");await window.clearStore(PRODUCTS);await window.clearStore(COMBOS);for(const p of data.products||[])await put(PRODUCTS,p);for(const c of data.combos||[])await put(COMBOS,c);await refresh();localStorage.setItem("sonia_last_sync",data.synced_at||new Date().toISOString());if($("syncStatus"))$("syncStatus").textContent=`Sincronizado: ${new Date(data.synced_at||Date.now()).toLocaleString("es-PE")} · ${data.products.length} productos · ${data.combos.length} combos`;return data}
async function pushLocalToCloud(){if(!isAdmin)throw Error("Solo ADMINSONIA puede publicar el catálogo.");const ps=await getAll(PRODUCTS),cs=await getAll(COMBOS);const result=await api("replace_catalog",{products:ps,combos:cs});if($("syncStatus"))$("syncStatus").textContent=`Catálogo publicado: ${result.products} productos y ${result.combos} combos.`;return result}

function money(n){return "S/ "+Number(n||0).toFixed(2)}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function discount(regular,offer){const r=Number(regular)||0,o=offer===null||offer===undefined||offer===""?r:Number(offer);return Math.max(0,r-o)}
function discountPct(regular,offer){const r=Number(regular)||0;return r?discount(r,offer)/r*100:0}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains(PRODUCTS))d.createObjectStore(PRODUCTS,{keyPath:"codigo"});if(!d.objectStoreNames.contains(COMBOS))d.createObjectStore(COMBOS,{keyPath:"id"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function getAll(store){return new Promise((resolve,reject)=>{const req=db.transaction(store,"readonly").objectStore(store).getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error)})}
function put(store,item){return new Promise((resolve,reject)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).put(item);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
function del(store,key){return new Promise((resolve,reject)=>{const tx=db.transaction(store,"readwrite");tx.objectStore(store).delete(key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)})}
async function refresh(){products=await getAll(PRODUCTS);combos=await getAll(COMBOS);renderProducts();renderCombos();fillMainProductSelect()}
async function seed(){if(!(await getAll(PRODUCTS)).length){for(const p of starter)await put(PRODUCTS,p)}await refresh()}
function switchView(view){$("searchView").classList.toggle("hidden",view!=="search");$("adminView").classList.toggle("hidden",view!=="admin");$("searchTab").classList.toggle("active",view==="search");$("adminTab").classList.toggle("active",view==="admin");if(view==="admin"&&!isAdmin){$("loginCard").classList.remove("hidden");$("adminPanel").classList.add("hidden")}if(view==="admin"&&isAdmin)refresh()}
function priceBlock(item,label){const regular=Number(item.precio_regular)||0,offer=item.precio_oferta===""||item.precio_oferta===null||item.precio_oferta===undefined?null:Number(item.precio_oferta),current=offer===null?regular:offer,d=discount(regular,offer);const benefitText=String(item.beneficio_adicional??"").trim();const hasBenefit=benefitText!==""&&!["ninguno","ninguna","no","no aplica","sin beneficio","n/a","na","-"].includes(normalize(benefitText));return `${hasBenefit?`<div class="benefit"><span class="benefit-icon">🎁</span><div><b>BENEFICIO ADICIONAL</b><div>${esc(benefitText)}</div></div></div>`:""}<div class="prices"><div class="price"><span>Precio regular</span><strong>${money(regular)}</strong></div><div class="price offer"><span>${offer===null?"Precio vigente":"Precio de oferta"}</span><strong>${money(current)}</strong></div></div><div class="line"><span>Tipo de oferta</span><b>${esc(item.tipo_oferta||"Sin oferta")}</b></div><div class="line"><span>Descuento aplicado</span><b class="saving">${money(d)} (${discountPct(regular,offer).toFixed(2)}%)</b></div>`}
function search(){if(!currentUser){toast("Inicia sesión con tu usuario y PIN para consultar el catálogo");switchView("admin");return}const code=$("query").value.trim().toUpperCase(),result=$("result"),empty=$("empty");if(!code){result.classList.add("hidden");empty.classList.remove("hidden");empty.textContent="Ingresa el código del producto para consultar sus precios y combos.";return}const p=products.find(x=>String(x.codigo).toUpperCase()===code);if(!p){result.classList.add("hidden");empty.classList.remove("hidden");empty.textContent="No encontramos el código "+code+". Verifica que esté escrito correctamente.";return}empty.classList.add("hidden");result.classList.remove("hidden");const related=combos.filter(c=>c.producto_principal===p.codigo).sort((a,b)=>a.nombre_combo.localeCompare(b.nombre_combo));result.innerHTML=`<div class="resulthead"><b>PRODUCTO ENCONTRADO</b><span class="pill">BASE LOCAL</span></div><h2 style="margin:14px 0 0">${esc(p.nombre)}</h2><div class="code">Código: ${esc(p.codigo)}</div>${priceBlock(p)}${related.length?`<button class="primary" id="moreCombos" type="button">VER MÁS · ${related.length} ${related.length===1?"COMBO DISPONIBLE":"COMBOS DISPONIBLES"}</button><div id="comboResults" class="hidden combo-results">${related.map((c,i)=>`<article class="combo-card"><div class="resulthead"><b>${esc(c.nombre_combo)}</b><span class="pill">COMBO ${i+1}</span></div><p class="muted">${esc(c.componentes)}</p>${priceBlock(c)}</article>`).join("")}</div>`:`<div class="muted no-combos">Este producto todavía no tiene combos o promociones adicionales.</div>`}`;const more=$("moreCombos");if(more)more.onclick=()=>{const panel=$("comboResults");const opening=panel.classList.contains("hidden");panel.classList.toggle("hidden");more.textContent=opening?"OCULTAR COMBOS":"VER MÁS · "+related.length+" "+(related.length===1?"COMBO DISPONIBLE":"COMBOS DISPONIBLES")}}
async function login(){const username=$("username").value.trim(),pin=$("pin").value.trim();if(!username||!/^[0-9]{6}$/.test(pin)){toast("Ingresa tu usuario y un PIN de 6 dígitos");return}try{const data=await api("login",{username,pin},false);saveSession(data);$("logoutSearchBtn").classList.remove("hidden");$("loginCard").classList.add("hidden");if(isAdmin){$("adminPanel").classList.remove("hidden");$("sessionLabel").textContent=currentUser.display_name;await syncFromCloud().catch(e=>{if($("syncStatus"))$("syncStatus").textContent="No se pudo sincronizar: "+e.message;toast("Sesión iniciada. Catálogo local disponible; sincronización pendiente.")});await loadUsers().catch(()=>{})}else{$("adminPanel").classList.add("hidden");switchView("search");await syncFromCloud().catch(e=>toast("Sesión iniciada; se usará la última copia local. "+e.message))}toast("Bienvenido/a, "+currentUser.display_name)}catch(e){toast(e.message)}}
async function logout(){try{if(cloudToken&&navigator.onLine)await api("logout")}catch(e){console.warn("logout",e)}clearSession();$("logoutSearchBtn").classList.add("hidden");$("pin").value="";$("username").value="";$("loginCard").classList.remove("hidden");$("adminPanel").classList.add("hidden");switchView("search");toast("Sesión cerrada")}
async function loadUsers(){if(!isAdmin)return;const data=await api("list_users");$("usersList").innerHTML=(data.users||[]).map(u=>`<div class="product"><div><strong>${esc(u.display_name)} · ${esc(u.username)}</strong><small>${u.role==="admin"?"Administrador":"Vendedora"} · ${u.active?"Activa":"Desactivada"}</small></div>${u.role==="seller"?`<div class="row actions"><button class="secondary small" data-user-pin="${esc(u.id)}">Cambiar PIN</button><button class="${u.active?"danger":"secondary"} small" data-user-active="${esc(u.id)}" data-active="${u.active?"true":"false"}">${u.active?"Desactivar":"Activar"}</button></div>`:""}</div>`).join("")||'<p class="muted">No hay usuarios registrados.</p>'}
async function createSeller(){const display_name=$("sellerName").value.trim(),username=$("sellerUsername").value.trim(),pin=$("sellerPin").value.trim();if(!display_name||!/^[A-Za-z0-9._-]{3,32}$/.test(username)||!/^\d{6}$/.test(pin)){toast("Revisa nombre, usuario (3–32 caracteres) y PIN de 6 dígitos");return}try{await api("create_seller",{display_name,username,pin});$("sellerName").value=$("sellerUsername").value=$("sellerPin").value="";await loadUsers();toast("Usuario creado correctamente")}catch(e){toast(e.message)}}
async function usersClick(e){const pinId=e.target.dataset.userPin,activeId=e.target.dataset.userActive;if(pinId){const pin=prompt("Escribe el nuevo PIN de 6 dígitos:");if(pin===null)return;if(!/^\d{6}$/.test(pin)){toast("El PIN debe tener 6 dígitos");return}try{await api("set_pin",{user_id:pinId,pin});toast("PIN actualizado. Las sesiones anteriores fueron cerradas.");await loadUsers()}catch(err){toast(err.message)}}if(activeId){const currently=e.target.dataset.active==="true";try{await api("set_active",{user_id:activeId,active:!currently});await loadUsers();toast(currently?"Cuenta desactivada":"Cuenta activada")}catch(err){toast(err.message)}}}
function clearProductForm(){["pCode","pName","pBenefit","pRegular","pOffer"].forEach(id=>$(id).value="");$("pType").value="Sin oferta";$("saveProductBtn").textContent="GUARDAR PRODUCTO"}
async function saveProduct(){if(!isAdmin)return;const codigo=$("pCode").value.trim().toUpperCase(),nombre=$("pName").value.trim(),beneficio=$("pBenefit").value.trim(),regular=Number($("pRegular").value),raw=$("pOffer").value,offer=raw===""?null:Number(raw);if(!codigo||!nombre||$("pRegular").value===""||!Number.isFinite(regular)||regular<0||(offer!==null&&(!Number.isFinite(offer)||offer<0))){toast("Completa código, nombre y precio regular correctamente");return}if(offer!==null&&offer>regular){toast("El precio de oferta no puede superar el precio regular");return}await put(PRODUCTS,{codigo,nombre,beneficio_adicional:beneficio,precio_regular:regular,tipo_oferta:offer===null?"Sin oferta":$("pType").value,precio_oferta:offer});clearProductForm();await refresh();try{await pushLocalToCloud();toast("Producto guardado y sincronizado")}catch(e){toast("Guardado localmente; nube pendiente: "+e.message)}}
function renderProducts(){if(!$("productsList"))return;$("productCount").textContent=products.length+" productos";$("productsList").innerHTML=[...products].sort((a,b)=>a.codigo.localeCompare(b.codigo)).map(p=>`<div class="product"><div><strong>${esc(p.codigo)} · ${esc(p.nombre)}</strong><small>${money(p.precio_oferta??p.precio_regular)} · Descuento ${money(discount(p.precio_regular,p.precio_oferta))}</small></div><div class="row actions"><button class="secondary small" data-pedit="${esc(p.codigo)}">Editar</button><button class="danger small" data-pdelete="${esc(p.codigo)}">Borrar</button></div></div>`).join("")||'<p class="muted">Todavía no hay productos.</p>'}
function fillMainProductSelect(){const select=$("cMain");if(!select)return;const old=select.value;select.innerHTML='<option value="">Selecciona el producto principal</option>'+[...products].sort((a,b)=>a.codigo.localeCompare(b.codigo)).map(p=>`<option value="${esc(p.codigo)}">${esc(p.codigo)} · ${esc(p.nombre)}</option>`).join("");if(products.some(p=>p.codigo===old))select.value=old}
function comboId(main,components){const key=normalize(components).slice(0,180);return String(main).trim().toUpperCase()+"::"+key}
function clearComboForm(){["cName","cComponents","cRegular","cOffer"].forEach(id=>$(id).value="");$("cMain").value="";$("cType").value="Precio especial";$("saveComboBtn").textContent="GUARDAR COMBO"}
async function saveCombo(){
 if(!isAdmin){toast("Ingresa a Administración para guardar combos");return}
 try{
  const productoPrincipal=$("cMain").value.trim().toUpperCase();
  const nombreCombo=$("cName").value.trim();
  const detalleComponentes=$("cComponents").value.trim();
  const precioRegular=num($("cRegular").value);
  const precioOfertaTexto=$("cOffer").value.trim();
  const precioOferta=precioOfertaTexto===""?null:num(precioOfertaTexto);
  if(!productoPrincipal||!nombreCombo||!detalleComponentes||$("cRegular").value.trim()===""||!Number.isFinite(precioRegular)||precioRegular<0||(precioOferta!==null&&(!Number.isFinite(precioOferta)||precioOferta<0))){toast("Completa producto principal, nombre, componentes y precio regular válido");return}
  if(!products.some(p=>String(p.codigo).trim().toUpperCase()===productoPrincipal)){toast("El producto principal no existe en la base de productos");return}
  if(precioOferta!==null&&precioOferta>precioRegular){toast("El precio de oferta no puede superar el precio regular");return}
  const id=comboId(productoPrincipal,detalleComponentes);
  await put(COMBOS,{id,producto_principal:productoPrincipal,nombre_combo:nombreCombo,componentes:detalleComponentes,precio_regular:precioRegular,tipo_oferta:precioOferta===null?"Sin oferta":$("cType").value,precio_oferta:precioOferta});
  await refresh();clearComboForm();try{await pushLocalToCloud();toast("Combo guardado y sincronizado")}catch(e){toast("Guardado localmente; nube pendiente: "+e.message)};
 }catch(error){console.error("saveCombo",error);toast("No se pudo guardar el combo: "+(error?.message||"error de almacenamiento"))}
}
function renderCombos(){if(!$("combosList"))return;$("comboCount").textContent=combos.length+" combos";$("combosList").innerHTML=[...combos].sort((a,b)=>a.producto_principal.localeCompare(b.producto_principal)||a.nombre_combo.localeCompare(b.nombre_combo)).map(c=>{const p=products.find(x=>x.codigo===c.producto_principal);return `<div class="product"><div><strong>${esc(c.producto_principal)} · ${esc(c.nombre_combo)}</strong><small>${esc(p?.nombre||"Producto principal no encontrado")} · ${money(c.precio_oferta??c.precio_regular)}</small></div><div class="row actions"><button class="secondary small" data-cedit="${esc(c.id)}">Editar</button><button class="danger small" data-cdelete="${esc(c.id)}">Borrar</button></div></div>`}).join("")||'<p class="muted">Todavía no hay combos.</p>'}
$("productsList").addEventListener("click",async e=>{const edit=e.target.dataset.pedit,delCode=e.target.dataset.pdelete;if(edit){const p=products.find(x=>x.codigo===edit);$("pCode").value=p.codigo;$("pName").value=p.nombre;$("pBenefit").value=p.beneficio_adicional||"";$("pRegular").value=p.precio_regular;$("pType").value=p.tipo_oferta||"Sin oferta";$("pOffer").value=p.precio_oferta??"";$("saveProductBtn").textContent="ACTUALIZAR PRODUCTO";window.scrollTo({top:0,behavior:"smooth"})}if(delCode&&confirm("¿Eliminar "+delCode+" y sus combos asociados del catálogo central?")){try{await api("delete_product",{codigo:delCode});await del(PRODUCTS,delCode);for(const c of combos.filter(x=>x.producto_principal===delCode))await del(COMBOS,c.id);await refresh();toast("Producto y combos eliminados de la nube y este equipo")}catch(err){toast("No se pudo eliminar en la nube: "+err.message)}}});
$("combosList").addEventListener("click",async e=>{const id=e.target.dataset.cedit,delId=e.target.dataset.cdelete;if(id){const c=combos.find(x=>x.id===id);$("cMain").value=c.producto_principal;$("cName").value=c.nombre_combo;$("cComponents").value=c.componentes;$("cRegular").value=c.precio_regular;$("cType").value=c.tipo_oferta||"Sin oferta";$("cOffer").value=c.precio_oferta??"";$("saveComboBtn").textContent="ACTUALIZAR COMBO";window.scrollTo({top:0,behavior:"smooth"})}if(delId&&confirm("¿Eliminar este combo del catálogo central?")){try{await api("delete_combo",{id:delId});await del(COMBOS,delId);await refresh();toast("Combo eliminado de la nube y este equipo")}catch(err){toast("No se pudo eliminar en la nube: "+err.message)}}});
function detectDelimiter(text){const sample=text.slice(0,12000),candidates=[",",";","\t"];let best=",",score=-1;for(const d of candidates){let quoted=false,count=0,lines=0;for(let i=0;i<sample.length;i++){const ch=sample[i];if(ch==='"'){if(quoted&&sample[i+1]==='"')i++;else quoted=!quoted}else if(!quoted&&ch===d)count++;else if(!quoted&&(ch==='\n'||ch==='\r')){lines++;if(ch==='\r'&&sample[i+1]==='\n')i++}}const current=lines?count/lines:count;if(current>score){score=current;best=d}}return best}
function parseCSV(text){text=String(text??'').replace(/^\uFEFF/,'');const delimiter=detectDelimiter(text),rows=[];let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'&&quoted&&text[i+1]==='"'){field+='"';i++}else if(c==='"')quoted=!quoted;else if(c===delimiter&&!quoted){row.push(field.trim());field=''}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field.trim());if(row.some(v=>v!==''))rows.push(row);row=[];field=''}else field+=c}row.push(field.trim());if(row.some(v=>v!==''))rows.push(row);return rows}
async function readTextFile(file){const buf=await file.arrayBuffer();for(const enc of ['utf-8','windows-1252']){try{return new TextDecoder(enc,{fatal:enc==='utf-8'}).decode(buf)}catch(e){}}return new TextDecoder('utf-8').decode(buf)}
function xmlDoc(bytes){return new DOMParser().parseFromString(new TextDecoder('utf-8').decode(bytes),'application/xml')}
async function unzipXlsx(file){const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer);let eocd=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65558);i--){if(view.getUint32(i,true)===0x06054b50){eocd=i;break}}if(eocd<0)throw Error('No se reconoce el archivo XLSX (ZIP inválido)');const count=view.getUint16(eocd+10,true),central=view.getUint32(eocd+16,true),entries=new Map();let pos=central;for(let n=0;n<count;n++){if(view.getUint32(pos,true)!==0x02014b50)throw Error('Estructura XLSX inválida');const method=view.getUint16(pos+10,true),compressed=view.getUint32(pos+20,true),nameLen=view.getUint16(pos+28,true),extraLen=view.getUint16(pos+30,true),commentLen=view.getUint16(pos+32,true),local=view.getUint32(pos+42,true),name=new TextDecoder().decode(bytes.slice(pos+46,pos+46+nameLen));entries.set(name,{method,compressed,local});pos+=46+nameLen+extraLen+commentLen}
 async function get(name){const e=entries.get(name);if(!e) return null;const lp=e.local,nl=view.getUint16(lp+26,true),el=view.getUint16(lp+28,true),from=lp+30+nl+el,data=bytes.slice(from,from+e.compressed);if(e.method===0)return data;if(e.method!==8)throw Error('Método de compresión XLSX no compatible');if(!('DecompressionStream'in window))throw Error('Este navegador no permite descomprimir XLSX. Usa CSV o actualiza Chrome.');const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(stream).arrayBuffer())}
 const wb=xmlDoc(await get('xl/workbook.xml')),rels=xmlDoc(await get('xl/_rels/workbook.xml.rels')),relMap=new Map([...rels.getElementsByTagName('Relationship')].map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]));const sheets=[...wb.getElementsByTagName('sheet')].map(x=>{let target=relMap.get(x.getAttribute('r:id'))||'';target=target.replace(/^\//,'');if(!target.startsWith('xl/'))target='xl/'+target;return{name:x.getAttribute('name'),path:target}});const ssBytes=await get('xl/sharedStrings.xml'),shared=ssBytes?[...xmlDoc(ssBytes).getElementsByTagName('si')].map(si=>[...si.getElementsByTagName('t')].map(t=>t.textContent).join('')):[];return {sheets,shared,readSheet:async index=>{const data=await get(sheets[index].path);if(!data)throw Error('No se pudo leer la hoja seleccionada');const doc=xmlDoc(data);if(doc.getElementsByTagName('parsererror').length)throw Error('La hoja Excel contiene XML inválido');const rows=[];for(const rowNode of [...doc.getElementsByTagName('row')]){const row=[];for(const cell of [...rowNode.getElementsByTagName('c')]){const ref=cell.getAttribute('r')||'',letters=(ref.match(/[A-Z]+/i)||['A'])[0].toUpperCase();let col=0;for(const ch of letters)col=col*26+ch.charCodeAt(0)-64;col--;const v=cell.getElementsByTagName('v')[0]?.textContent??'';let value=v;if(cell.getAttribute('t')==='s')value=shared[Number(v)]??'';else if(cell.getAttribute('t')==='inlineStr')value=[...cell.getElementsByTagName('t')].map(t=>t.textContent).join('');else if(cell.getAttribute('t')==='b')value=v==='1'?'TRUE':'FALSE';row[col]=value}rows.push(row.map(x=>x??''))}return rows}}}
async function readWorkbookRows(file){const ext=(file.name.split('.').pop()||'').toLowerCase();if(ext==='csv'||file.type==='text/csv')return parseCSV(await readTextFile(file));if(ext!=='xlsx')throw Error('Formato no compatible. Selecciona un archivo .xlsx o .csv');const book=await unzipXlsx(file);if(!book.sheets.length)throw Error('El Excel no contiene hojas');let selected=0;if(book.sheets.length>1){const options=book.sheets.map((x,i)=>`${i+1}. ${x.name}`).join('\n');const answer=prompt('Tu Excel tiene varias hojas. Escribe el número de la hoja que deseas importar:\n\n'+options,'1');if(answer===null)throw Error('Importación cancelada');selected=Number(answer)-1;if(!Number.isInteger(selected)||selected<0||selected>=book.sheets.length)throw Error('Número de hoja no válido')}return book.readSheet(selected)}
function normalize(s){return String(s??"").replace(/^\uFEFF/,"").replace(/[\u200B-\u200D\u2060\u00A0]/g," ").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"")}
function findHeader(rows, requiredGroups){for(let i=0;i<Math.min(rows.length,15);i++){const h=(rows[i]||[]).map(normalize);if(requiredGroups.every(group=>group.some(k=>h.includes(normalize(k)))))return {index:i,head:h}}return {index:-1,head:[]}}
function cell(row,index){return index<0?"":String(row?.[index]??"").trim()}
function num(s){let v=String(s??"").trim().replace(/s\/\.?/ig,"").replace(/\s/g,"").replace(/[^0-9,.-]/g,"");if(!v)return NaN;const comma=v.lastIndexOf(","),dot=v.lastIndexOf(".");if(comma>=0&&dot>=0){if(comma>dot)v=v.replace(/\./g,"").replace(",",".");else v=v.replace(/,/g,"")}else if(comma>=0){const decimals=v.length-comma-1;v=decimals<=2?v.replace(",","."):v.replace(/,/g,"")}else if((v.match(/\./g)||[]).length>1){const parts=v.split(".");const dec=parts.pop();v=parts.join("")+"."+dec}return Number(v)}
async function importProducts(){
 if(!isAdmin)return;
 const file=$("productCsv").files[0];
 if(!file){toast("Selecciona un archivo Excel (.xlsx) o CSV (.csv) de productos");return}
 try{
  const rows=await readWorkbookRows(file);
  const header=findHeader(rows,[["codigo","cod_producto","codigo_producto"],["nombre_del_producto","nombre_producto","producto","nombre"],["precio_regular","precio","precio_venta"]]);
  if(header.index<0)throw Error("No encuentro los encabezados CODIGO, NOMBRE DEL PRODUCTO y PRECIO REGULAR");
  const head=header.head;
  const idx=(...keys)=>{for(const key of keys){const position=head.indexOf(normalize(key));if(position>=0)return position}return -1};
  const ci=idx("codigo","cod_producto","codigo_producto"),ni=idx("nombre_del_producto","nombre_producto","producto","nombre"),ri=idx("precio_regular","precio","precio_venta"),ti=idx("tipo_de_oferta","tipo_oferta","tipo_promocion"),oi=idx("precio_de_oferta","precio_oferta","precio_promocional"),bi=idx("beneficio_adicional","beneficios_adicionales","beneficio","regalo_sorpresa","beneficio_extra","regalo","obsequio","beneficio_adicional_del_producto");
  let count=0,skipped=0;
  for(const r of rows.slice(header.index+1)){
   const codigo=cell(r,ci).toUpperCase(),nombre=cell(r,ni),regular=num(cell(r,ri)),offerRaw=cell(r,oi),offer=oi<0||!offerRaw?null:num(offerRaw);
   if(!codigo&&!nombre&&!cell(r,ri))continue;
   if(!codigo||!nombre||!Number.isFinite(regular)||regular<0||(offer!==null&&(!Number.isFinite(offer)||offer<0||offer>regular))){skipped++;continue}
   const previous=products.find(p=>String(p.codigo).toUpperCase()===codigo);
   const incomingBenefit=bi>=0?cell(r,bi):"";const benefit=bi>=0?(incomingBenefit||""):(previous?.beneficio_adicional||"");
   await put(PRODUCTS,{codigo,nombre,beneficio_adicional:benefit,precio_regular:regular,tipo_oferta:cell(r,ti)||(offer===null?"Sin oferta":"Precio especial"),precio_oferta:offer});count++;
  }
  await refresh();
  if(!count)throw Error("No se importaron productos. Revisa los encabezados y los precios.");
  try{await pushLocalToCloud()}catch(syncError){console.warn("cloud sync",syncError)}
  const withBenefits=products.filter(p=>String(p.beneficio_adicional||"").trim()&&!["ninguno","ninguna","no","no aplica","sin beneficio","n/a","na","-"].includes(normalize(p.beneficio_adicional))).length;toast(`${count} productos importados/actualizados; ${withBenefits} con beneficio adicional${skipped?`; ${skipped} filas omitidas`:""}`);
 }catch(e){console.error("importProducts",e);toast("Error al importar: "+e.message)}
}
async function importCombos(){
 if(!isAdmin)return;
 const file=$("comboCsv").files[0];
 if(!file){toast("Selecciona el Excel (.xlsx) o CSV (.csv) de combos");return}
 try{
  const rows=await readWorkbookRows(file);
  if(!rows.length)throw Error("La hoja seleccionada está vacía");
  const header=findHeader(rows,[
   ["producto_principal","codigo_producto_principal","codigo_del_producto_principal"],
   ["nombre_del_combo","nombre_combo","combo"],
   ["componentes","productos_incluidos","detalle_combo"],
   ["precio_regular","precio"]
  ]);
  if(header.index<0)throw Error("No encuentro los encabezados requeridos: PRODUCTO PRINCIPAL, NOMBRE DEL COMBO, COMPONENTES y PRECIO REGULAR.");
  const head=header.head;
  const idx=(...keys)=>{for(const key of keys){const position=head.indexOf(normalize(key));if(position>=0)return position}return -1};
  const colPrincipal=idx("producto_principal","codigo_producto_principal","codigo_del_producto_principal"),
        colNombre=idx("nombre_del_combo","nombre_combo","combo"),
        colComponentes=idx("componentes","productos_incluidos","detalle_combo"),
        colRegular=idx("precio_regular","precio"),
        colTipo=idx("tipo_de_oferta","tipo_oferta","tipo_promocion"),
        colOferta=idx("precio_de_oferta","precio_oferta","precio_promocional");
  const productByCode=new Map(products.map(p=>[String(p.codigo).trim().toUpperCase(),p]));
  const imported=[], seen=new Set();let blank=0,invalid=0,missingMain=0,duplicates=0;
  for(const row of rows.slice(header.index+1)){
   const productoPrincipal=cell(row,colPrincipal).toUpperCase();
   const nombreCombo=cell(row,colNombre);
   const detalleComponentes=cell(row,colComponentes);
   const precioRegularRaw=cell(row,colRegular);
   const precioOfertaRaw=cell(row,colOferta);
   if(!productoPrincipal&&!nombreCombo&&!detalleComponentes&&!precioRegularRaw&&!precioOfertaRaw){blank++;continue}
   const precioRegular=num(precioRegularRaw);
   const precioOferta=colOferta<0||!precioOfertaRaw?null:num(precioOfertaRaw);
   if(!productByCode.has(productoPrincipal)){missingMain++;continue}
   if(!nombreCombo||!detalleComponentes||!Number.isFinite(precioRegular)||precioRegular<0||(precioOferta!==null&&(!Number.isFinite(precioOferta)||precioOferta<0||precioOferta>precioRegular))){invalid++;continue}
   const id=comboId(productoPrincipal,detalleComponentes);
   if(seen.has(id)){duplicates++;continue}
   seen.add(id);
   imported.push({id,producto_principal:productoPrincipal,nombre_combo:nombreCombo,componentes:detalleComponentes,tipo_oferta:cell(row,colTipo)||(precioOferta===null?"Sin oferta":"Precio especial"),precio_regular:precioRegular,precio_oferta:precioOferta});
  }
  if(!imported.length)throw Error("No se importaron combos. Revisa el Excel y que los productos principales existan en el catálogo.");
  if(missingMain||invalid||duplicates)throw Error(`Importación cancelada para proteger el catálogo. Filas con producto principal inexistente: ${missingMain}; filas inválidas: ${invalid}; duplicados por producto + componentes: ${duplicates}. Corrige el Excel y vuelve a intentarlo.`);
  const ok=confirm(`Vas a reemplazar TODOS los combos actuales por los ${imported.length} combos del archivo.\n\n• Los combos nuevos se agregarán.\n• Los combos editados se actualizarán.\n• Los que ya no estén en el Excel se retirarán.\n\nLos productos no se modificarán. ¿Deseas continuar?`);
  if(!ok)return;
  const result=await api("replace_combos",{combos:imported});
  await window.clearStore(COMBOS);
  for(const combo of imported)await put(COMBOS,combo);
  await refresh();
  if($("syncStatus"))$("syncStatus").textContent=`Combos publicados: ${result.combos} · ${new Date().toLocaleString("es-PE")}`;
  toast(`Catálogo de combos reemplazado: ${result.combos} combos. Se retiraron los registros anteriores que no figuran en el Excel.`);
 }catch(error){console.error("importCombos",error);toast("No se actualizó el catálogo: "+(error?.message||"error desconocido"))}
}
function download(name,content,type){
 try{
  const blob=new Blob([content],{type});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url;a.download=name;a.style.display="none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
  return true;
 }catch(error){console.error("download",error);toast("No se pudo iniciar la descarga. Revisa los permisos de descargas del navegador.");return false}
}
function csvQuote(v){return '"'+String(v??"").replace(/"/g,'""')+'"'}
function exportProducts(){const cols=["codigo","nombre_del_producto","beneficio_adicional","precio_regular","tipo_de_oferta","precio_de_oferta","descuento_aplicado"];download("sonia_productos.csv","\ufeff"+[cols.join(","),...products.map(p=>cols.map(k=>csvQuote(k==="descuento_aplicado"?discount(p.precio_regular,p.precio_oferta).toFixed(2):p[k])).join(","))].join("\r\n"),"text/csv;charset=utf-8")}
function exportCombos(){const cols=["producto_principal","nombre_del_combo","componentes","precio_regular","tipo_de_oferta","precio_de_oferta","descuento_aplicado"];download("sonia_combos.csv","\ufeff"+[cols.join(","),...combos.map(c=>cols.map(k=>csvQuote(k==="descuento_aplicado"?discount(c.precio_regular,c.precio_oferta).toFixed(2):c[k])).join(","))].join("\r\n"),"text/csv;charset=utf-8")}
async function exportJSON(){
 try{
  // Leer directamente de IndexedDB para respaldar siempre los datos persistidos.
  const savedProducts=await getAll(PRODUCTS);
  const savedCombos=await getAll(COMBOS);
  const payload={version:1,fecha_respaldo:new Date().toISOString(),productos:savedProducts,combos:savedCombos};
  const ok=download("sonia_respaldo_completo.json",JSON.stringify(payload,null,2),"application/json");
  if(ok)toast(`Respaldo preparado: ${savedProducts.length} productos y ${savedCombos.length} combos`);
 }catch(error){console.error("exportJSON",error);toast("No se pudo generar el respaldo: "+(error?.message||"error desconocido"))}
}
function productTemplate(){download("plantilla_productos_sonia.csv","\ufeffcodigo,nombre_del_producto,beneficio_adicional,precio_regular,tipo_de_oferta,precio_de_oferta,descuento_aplicado\r\nCAM001,Cama marca X de 2 plazas,Regalo sorpresa,1000,Sin oferta,,0.00\r\n","text/csv;charset=utf-8")}
function comboTemplate(){download("plantilla_combos_sonia.csv","\ufeffproducto_principal,nombre_del_combo,componentes,precio_regular,tipo_de_oferta,precio_de_oferta,descuento_aplicado\r\nCAM001,Cama + colchón Paraíso,Cama marca X de 2 plazas + colchón Paraíso de 2 plazas,1350,Precio especial,1200,150.00\r\n","text/csv;charset=utf-8")}

$("searchTab").onclick=()=>switchView("search");$("adminTab").onclick=()=>switchView("admin");$("searchBtn").onclick=search;$("query").addEventListener("keydown",e=>{if(e.key==="Enter")search()});$("loginBtn").onclick=login;$("createSellerBtn").onclick=createSeller;$("usersList").addEventListener("click",usersClick);$("pushCloudBtn").onclick=async()=>{try{const r=await pushLocalToCloud();toast(`Nube actualizada: ${r.products} productos y ${r.combos} combos`)}catch(e){toast(e.message)}};$("pullCloudBtn").onclick=async()=>{try{const r=await syncFromCloud();toast(`Catálogo descargado: ${r.products.length} productos y ${r.combos.length} combos`)}catch(e){toast(e.message)}};$("pin").addEventListener("keydown",e=>{if(e.key==="Enter")login()});$("username").addEventListener("keydown",e=>{if(e.key==="Enter")login()});$("saveProductBtn").onclick=saveProduct;$("clearProductBtn").onclick=clearProductForm;$("saveComboBtn").onclick=saveCombo;$("clearComboBtn").onclick=clearComboForm;$("importProductsBtn").onclick=importProducts;$("importCombosBtn").onclick=importCombos;$("exportProductsBtn").onclick=exportProducts;$("exportCombosBtn").onclick=exportCombos;$("backupBtn").onclick=exportJSON;$("productTemplateBtn").onclick=productTemplate;$("comboTemplateBtn").onclick=comboTemplate;$("logoutBtn").onclick=logout;$("logoutSearchBtn").onclick=logout;
function connection(){$("connection").textContent=navigator.onLine?"● LISTA":"● SIN INTERNET"}window.addEventListener("online",connection);window.addEventListener("offline",connection);connection();
(async()=>{try{db=await openDB();await seed();if(currentUser){$("logoutSearchBtn").classList.remove("hidden");if($("sessionLabel"))$("sessionLabel").textContent=currentUser.display_name||currentUser.username;if(isAdmin){$("loginCard").classList.add("hidden");$("adminPanel").classList.remove("hidden")}if(navigator.onLine){try{const me=await api("me");currentUser=me.user;localStorage.setItem(USER_KEY,JSON.stringify(currentUser));isAdmin=currentUser.role==="admin";if(isAdmin){$("adminPanel").classList.remove("hidden");await loadUsers().catch(()=>{})}await syncFromCloud()}catch(e){clearSession();toast("Tu sesión venció. Inicia sesión nuevamente.")}}}if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js?v=5.2.2",{updateViaCache:"none"}).then(reg=>reg.update()).catch(()=>{})}catch(e){toast("No se pudo iniciar la base de datos local")}})();
