const $ = s => document.querySelector(s);
const money = n => "₹" + Number(n).toLocaleString("en-IN");
const getProduct = id => PRODUCTS.find(p => p.id === Number(id));
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem("threadly_" + key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem("threadly_" + key, JSON.stringify(value)); } catch {} };
const state = {category:"all",query:"",sort:"featured",saved:read("saved",[]),cart:read("cart",{})};
let toastTimer;

function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2100);}

function openOverlay() {
  $("#overlay").classList.add("show");
}


function closePanels() {
  $("#overlay").classList.remove("show");
  $("#cartDrawer").classList.remove("open");
  $("#quickView").classList.remove("open");

  const deliveryDrawer = document.querySelector("#deliveryDrawer");
  if (deliveryDrawer) {
    deliveryDrawer.classList.remove("open");
  }
}

function openDeliveryForm() {
  let drawer = document.querySelector("#deliveryDrawer");

  if (!drawer) {
    document.body.insertAdjacentHTML("beforeend", `
      <aside class="drawer" id="deliveryDrawer">
        <div class="drawer-head">
          <div>
            <p>THREADLY CHECKOUT</p>
            <h2>Delivery details</h2>
          </div>
          <button class="close-btn" data-action="close">&times;</button>
        </div>

        <div class="drawer-body">
          <p>Choose where we should deliver your order.</p>

          <div id="savedAddresses">
            <p>Loading saved addresses...</p>
          </div>
          <button type="button" id="continueToPayment" class="full">
  CONTINUE TO PAYMENT →
</button>

          <button type="button" id="addNewAddress" class="full">
            + ADD A NEW ADDRESS
          </button>

          <form id="deliveryForm" hidden>
            <h3>Add delivery address</h3>

            <div class="delivery-field">
              <label>Full name</label>
              <input name="recipient_name" required placeholder="Your full name">
            </div>

            <div class="delivery-field">
              <label>Phone number</label>
              <input name="phone" required type="tel"
                inputmode="numeric" pattern="[0-9]{10}"
                maxlength="10" placeholder="10-digit mobile number">
            </div>

            <div class="delivery-field">
              <label>Address line 1</label>
              <input name="address_line1" required
                placeholder="House number, building, street">
            </div>

            <div class="delivery-field">
              <label>Address line 2 (optional)</label>
              <input name="address_line2" placeholder="Area, landmark">
            </div>

            <div class="delivery-field">
              <label>City</label>
              <input name="city" required placeholder="City">
            </div>

            <div class="delivery-field">
              <label>State</label>
              <input name="state" required placeholder="State">
            </div>

            <div class="delivery-field">
              <label>PIN code</label>
              <input name="postal_code" required
                inputmode="numeric" pattern="[0-9]{6}"
                maxlength="6" placeholder="6-digit PIN code">
            </div>

            <button class="full" type="submit">
              SAVE ADDRESS
            </button>
          </form>
        </div>
      </aside>
    `);

    drawer = document.querySelector("#deliveryDrawer");

    const addressList = drawer.querySelector("#savedAddresses");
    const form = drawer.querySelector("#deliveryForm");
    const addButton = drawer.querySelector("#addNewAddress");
    const paymentButton = drawer.querySelector("#continueToPayment");

paymentButton.addEventListener("click", () => {
  const selected = window.threadlySelectedAddress;

  if (!selected) {
    toast("Please select a delivery address first.");
    return;
  }

  // Calculate the actual cart total
  const productIds = Object.keys(state.cart)
    .map(Number)
    .filter(id => getProduct(id));

  const total = productIds.reduce((sum, id) => {
    const product = getProduct(id);
    return sum + product.price * state.cart[id];
  }, 0);

  if (total <= 0) {
    toast("Your bag is empty.");
    return;
  }

  const body = drawer.querySelector(".drawer-body");

  // Hide the address selection
  addressList.hidden = true;
  addButton.hidden = true;
  form.hidden = true;
  paymentButton.hidden = true;

  // Create the payment screen
  let paymentScreen = drawer.querySelector("#threadlyPaymentScreen");

  if (!paymentScreen) {
    paymentScreen = document.createElement("div");
    paymentScreen.id = "threadlyPaymentScreen";
    body.appendChild(paymentScreen);
  }

  paymentScreen.hidden = false;

  paymentScreen.innerHTML = `
    <button type="button" id="backToAddress" class="payment-back">
      ← BACK TO ADDRESS
    </button>

    <p class="payment-eyebrow">THREADLY CHECKOUT</p>
    <h2 class="payment-title">Complete your order.</h2>

    <div class="payment-address">
      <p class="payment-label">DELIVERING TO</p>
      <strong id="paymentName"></strong>
      <p id="paymentAddress"></p>
      <p id="paymentPhone"></p>
    </div>

    <p class="payment-label">SELECT PAYMENT METHOD</p>

    <label class="payment-option">
      <input type="radio" name="paymentMethod" value="UPI" checked>
      <span>
        <strong>UPI</strong>
        <small>Google Pay · PhonePe · Paytm</small>
      </span>
    </label>
    <div class="upi-qr-section">
  <p>SCAN TO PAY WITH ANY UPI APP</p>

  <img
    src="assets/paytm-upi-qr.jpeg"
    alt="Threadly UPI payment QR code"
  >

  <strong>7676806233@ptaxis</strong>

  <small>
    Scan using Google Pay, PhonePe, Paytm or BHIM.
  </small>
</div>

    <label class="payment-option">
      <input type="radio" name="paymentMethod" value="Card">
      <span>
        <strong>Credit / Debit Card</strong>
        <small>Visa · Mastercard · RuPay</small>
      </span>
    </label>

    <label class="payment-option">
      <input type="radio" name="paymentMethod" value="Net Banking">
      <span>
        <strong>Net Banking</strong>
        <small>Pay through your bank</small>
      </span>
    </label>

    <div class="payment-total">
      <span>Total amount</span>
      <strong id="paymentTotal"></strong>
    </div>

    <button type="button" id="demoPayButton" class="payment-pay">
      PAY NOW →
    </button>

    <p class="payment-disclaimer">
      Demo checkout only. No money will be charged.
    </p>
  `;

  // Insert the selected address safely
  paymentScreen.querySelector("#paymentName").textContent =
    selected.recipient_name;

  paymentScreen.querySelector("#paymentAddress").textContent = [
    selected.address_line1,
    selected.address_line2,
    selected.city,
    selected.state,
    selected.postal_code
  ].filter(Boolean).join(", ");

  paymentScreen.querySelector("#paymentPhone").textContent =
    selected.phone;

  paymentScreen.querySelector("#paymentTotal").textContent =
    money(total);

  // Return to address selection
  paymentScreen.querySelector("#backToAddress").addEventListener("click", () => {
    paymentScreen.hidden = true;
    addressList.hidden = false;
    addButton.hidden = false;
    paymentButton.hidden = false;
  });

  // Demo payment action
  paymentScreen.querySelector("#demoPayButton").addEventListener("click", () => {
    const method = paymentScreen.querySelector(
      'input[name="paymentMethod"]:checked'
    ).value;

    toast(`Demo only: ${method} payment is not connected yet.`);
  });
});
    // Load addresses belonging to the logged-in customer
    async function loadSavedAddresses(selectedId = null) {
      const { data: { user }, error: userError } =
        await window.threadlySupabase.auth.getUser();

      if (userError || !user) {
        addressList.textContent = "Please log in again to view your addresses.";
        return;
      }

      const { data: addresses, error } = await window.threadlySupabase
        .from("addresses")
        .select("*")
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Address loading error:", error);
        addressList.textContent = "Could not load your saved addresses.";
        return;
      }

      addressList.innerHTML = "";

      if (!addresses || addresses.length === 0) {
        addressList.textContent = "You have no saved addresses yet.";
        form.hidden = false;
        addButton.hidden = true;
        return;
      }

      addButton.hidden = false;

      addresses.forEach((address) => {
        const card = document.createElement("label");
        card.className = "saved-address-card";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "selectedAddress";
        radio.value = address.id;

        const details = document.createElement("div");
        details.className = "saved-address-details";

        const name = document.createElement("strong");
        name.textContent = address.recipient_name;

        const phone = document.createElement("p");
        phone.textContent = address.phone;

        const location = document.createElement("p");
        location.textContent = [
          address.address_line1,
          address.address_line2,
          address.city,
          address.state,
          address.postal_code
        ].filter(Boolean).join(", ");

        details.append(name, phone, location);
        card.append(radio, details);
        addressList.appendChild(card);

        if (selectedId === address.id || (!selectedId && address.is_default)) {
          radio.checked = true;
        }

        radio.addEventListener("change", () => {
          window.threadlySelectedAddress = address;
        });
      });

      const selectedRadio = addressList.querySelector(
        'input[name="selectedAddress"]:checked'
      );

      if (selectedRadio) {
        window.threadlySelectedAddress =
          addresses.find((address) => address.id === selectedRadio.value);
      } else {
        window.threadlySelectedAddress = null;
      }
    }

    // Show the new-address form
    addButton.addEventListener("click", () => {
      form.hidden = false;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Save a new address
    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const formData = new FormData(form);
      const address = Object.fromEntries(formData.entries());

      const { data: { user }, error: userError } =
        await window.threadlySupabase.auth.getUser();

      if (userError || !user) {
        toast("Please log in again.");
        window.threadlyOpenAuth();
        return;
      }

      const { data: newAddress, error } = await window.threadlySupabase
        .from("addresses")
        .insert({
          user_id: user.id,
          recipient_name: address.recipient_name.trim(),
          phone: address.phone.trim(),
          address_line1: address.address_line1.trim(),
          address_line2: address.address_line2.trim() || null,
          city: address.city.trim(),
          state: address.state.trim(),
          postal_code: address.postal_code.trim(),
          country: "India",
          is_default: false
        })
        .select()
        .single();

      if (error) {
        console.error("Address save error:", error);
        toast("Could not save address. Please try again.");
        return;
      }

      toast("Address saved successfully!");

      form.reset();
      form.hidden = true;

      await loadSavedAddresses(newAddress.id);
    });

    // Make the function available when opening checkout
    drawer.loadSavedAddresses = loadSavedAddresses;
  }

  closePanels();
  openOverlay();
  drawer.classList.add("open");

  // Refresh saved addresses whenever checkout opens
  drawer.loadSavedAddresses();
}



function openCart() {
  closePanels();
  openOverlay();
  $("#cartDrawer").classList.add("open");
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2100);
}

function countCart() {
  return Object.values(state.cart).reduce((a, b) => a + b, 0);
}

function updateCounters() {
  $("#cartCount").textContent = countCart();
  $("#savedCount").textContent = state.saved.length;
  $("#bagSub").textContent = ` (${countCart()})`;
}

function renderProducts(){
  let list=PRODUCTS.filter(p=>{
    const cat=state.category==="all" || (state.category==="saved"?state.saved.includes(p.id):p.category===state.category);
    const q=`${p.name} ${p.brand} ${p.fit} ${p.desc}`.toLowerCase();
    return cat && (!state.query || q.includes(state.query.toLowerCase()));
  });
  if(state.sort==="low")list.sort((a,b)=>a.price-b.price);
  if(state.sort==="high")list.sort((a,b)=>b.price-a.price);
  $("#resultCount").textContent=`${list.length} ${list.length===1?"piece":"pieces"}`;
  $("#grid").innerHTML=list.length?list.map((p,i)=>`
    <article class="product-card" style="animation-delay:${Math.min(i*45,400)}ms" data-action="view" data-id="${p.id}">
      <div class="product-media" style="--tone:${p.tone}">
        <img src="${p.image}" alt="${p.name} styled fashion reference" loading="lazy" onerror="this.style.opacity='.15'">
        <span class="product-badge">${p.tag}</span>
        <button class="heart ${state.saved.includes(p.id)?"saved":""}" data-action="save" data-id="${p.id}" aria-label="Save ${p.name}">${state.saved.includes(p.id)?"♥":"♡"}</button>
        <div class="quick-hint">QUICK VIEW + DETAILS</div>
      </div>
      <div class="product-meta"><div class="product-brand">${p.brand}</div><h3>${p.name}</h3><div class="product-bottom"><span class="product-price">${money(p.price)}</span><span class="product-fit">${p.fit}</span></div></div>
    </article>`).join(""):`<div class="empty-state">No pieces found here yet. Try another filter or search.</div>`;
  observeReveals();
}
function setCategory(category){
  state.category=category;
  document.querySelectorAll(".filter-pill").forEach(b=>b.classList.toggle("active",b.dataset.cat===category));
  renderProducts();
  if(category==="men"||category==="women")$("#shop").scrollIntoView({behavior:"smooth"});
}
function toggleSaved(id){
  state.saved=state.saved.includes(id)?state.saved.filter(x=>x!==id):[...state.saved,id];
  write("saved",state.saved);updateCounters();renderProducts();
  toast(state.saved.includes(id)?"Saved to your edit":"Removed from saved");
}
function viewProduct(id){
  const p=getProduct(id);if(!p)return;
  $("#quickPhoto").innerHTML=`<img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover">`;
  $("#quickInfo").innerHTML=`<div class="product-brand">${p.brand} · ${p.tag}</div><h2>${p.name}</h2><div class="quick-price">${money(p.price)}</div><p>${p.desc}</p><p><b>Fit:</b> ${p.fit}<br><b>Category:</b> ${p.category==="men"?"Men":"Women"}</p><p class="retailer-note">Retailer-listed India price observed 10 Dec 2026. Availability and price can change. The photo is editorial styling inspiration, not an exact SKU image.</p><a class="retailer-link" href="${p.url}" target="_blank" rel="noopener">View current listing at ${p.retailer} ↗</a><br><button class="pill-button dark" style="margin-top:25px" data-action="add" data-id="${p.id}">Add to my outfit <span>＋</span></button>`;
  openOverlay();$("#quickView").classList.add("open");
}
function addToCart(id){state.cart[id]=(state.cart[id]||0)+1;write("cart",state.cart);renderCart();updateCounters();toast("Added to your bag");}
function changeQty(id,delta){state.cart[id]=(state.cart[id]||0)+delta;if(state.cart[id]<=0)delete state.cart[id];write("cart",state.cart);renderCart();updateCounters();}
function renderCart(){
  const ids=Object.keys(state.cart).map(Number).filter(id=>getProduct(id));
  $("#cartBody").innerHTML=ids.length?ids.map(id=>{const p=getProduct(id);return `<div class="cart-line"><img src="${p.image}" alt="${p.name}"><div><h4>${p.name}</h4><p>${p.brand} · ${money(p.price)}</p><div class="qty"><button data-action="qty" data-id="${id}" data-delta="-1">−</button><span>${state.cart[id]}</span><button data-action="qty" data-id="${id}" data-delta="1">+</button></div></div><strong>${money(p.price*state.cart[id])}</strong></div>`}).join(""):`<div class="empty-state">Your bag is looking a little empty.<br>Find a piece that feels like you.</div>`;
  $("#cartTotal").textContent=money(ids.reduce((sum,id)=>sum+getProduct(id).price*state.cart[id],0));
}
function renderOutfits(){
  $("#outfits").innerHTML=OUTFITS.map((o,i)=>`<article class="look-card"><img src="${o.image}" alt="${o.title}" loading="lazy"><div><span>${o.label} / 0${i+1}</span><h3>${o.title}</h3><p>${o.sub}</p><button data-action="look" data-index="${i}">Build this look ↗</button></div></article>`).join("");
}
function addLook(index){
  const outfit=OUTFITS[index];outfit.ids.forEach(id=>state.cart[id]=(state.cart[id]||0)+1);
  write("cart",state.cart);renderCart();updateCounters();openCart();toast(`${outfit.title} added to your bag`);
}
const moods={
 electric:{bg:"#d5ef55",word:"ELECTRIC<br>ENERGY",chip:"COLOUR STORY 01",image:"https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=850&q=85"},
 earth:{bg:"#c7a98a",word:"EARTH<br>BOUND",chip:"COLOUR STORY 02",image:"https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=850&q=85"},
 soft:{bg:"#e8b9c7",word:"SOFT<br>FOCUS",chip:"COLOUR STORY 03",image:"https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=850&q=85"},
 night:{bg:"#7885bd",word:"AFTER<br>DARK",chip:"COLOUR STORY 04",image:"https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=850&q=85"}
};
function setMood(name){
  const m=moods[name];if(!m)return;
  document.querySelectorAll(".mood").forEach(b=>b.classList.toggle("active",b.dataset.mood===name));
  const stage=$("#labStage");stage.classList.add("remixing");
  setTimeout(()=>{stage.style.background=m.bg;$("#labWord").innerHTML=m.word;$("#labChip").textContent=m.chip;$("#labImage").src=m.image;stage.classList.remove("remixing");},180);
}
function observeReveals(){
  const nodes=document.querySelectorAll(".product-card:not(.observed)");
  if(!("IntersectionObserver" in window)){nodes.forEach(n=>n.classList.add("visible"));return;}
  const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");io.unobserve(entry.target);}}),{threshold:.08});
  nodes.forEach(n=>{n.classList.add("reveal","observed");io.observe(n);});
}
document.addEventListener("click",e=>{
  const action=e.target.closest("[data-action]");if(!action)return;
  const id=Number(action.dataset.id);
  switch(action.dataset.action){
    case "category":setCategory(action.dataset.cat);break;
    case "view":if(!e.target.closest(".heart"))viewProduct(id);break;
    case "save":e.stopPropagation();toggleSaved(id);break;
    case "add":e.stopPropagation();addToCart(id);break;
    case "cart":openCart();break;
    case "close":closePanels();break;
    case "qty":changeQty(id,Number(action.dataset.delta));break;
    case "look":addLook(Number(action.dataset.index));break;
    

case "checkout": {
  window.threadlySupabase.auth.getSession().then(({ data, error }) => {
    if (error) {
      toast("Unable to verify your account. Please try again.");
      return;
    }

    if (!data.session) {
      window.threadlyOpenAuth();
      return;
    }

    openDeliveryForm();
  });

  break;
}
  }

  
});
$("#overlay").addEventListener("click",closePanels);
$("#search").addEventListener("input",e=>{state.query=e.target.value;renderProducts();});
$("#sort").addEventListener("change",e=>{state.sort=e.target.value;renderProducts();});
$("#wishlistNav").addEventListener("click",()=>{setCategory("saved");$("#shop").scrollIntoView({behavior:"smooth"});});
document.querySelectorAll(".mood").forEach(b=>b.addEventListener("click",()=>setMood(b.dataset.mood)));
$("#shuffleLook").addEventListener("click",()=>{const keys=Object.keys(moods);const current=document.querySelector(".mood.active")?.dataset.mood;const next=keys.filter(k=>k!==current)[Math.floor(Math.random()*3)];setMood(next);toast("Mood remixed ✳");});
$("#menuToggle").addEventListener("click",()=>$(".main-nav").classList.toggle("open"));
document.querySelectorAll(".main-nav a").forEach(a=>a.addEventListener("click",()=>$(".main-nav").classList.remove("open")));
$("#newsletterForm").addEventListener("submit",e=>{e.preventDefault();toast("You're on the list. Stay stylish.");e.target.reset();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePanels();});
renderProducts();renderOutfits();renderCart();updateCounters();observeReveals();
