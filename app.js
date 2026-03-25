import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getFirestore, collection, addDoc, getDocs, onSnapshot, 
    query, where, updateDoc, doc, setDoc, deleteDoc 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// --- REPLACE WITH YOUR FIREBASE CONFIG ---
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// --- Firebase Initializer with Demo Fallback ---
let db;
let isDemoMode = false;

try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
} catch (e) {
    console.warn("Firebase failed to load. Entering Demo Mode.", e);
    isDemoMode = true;
}

// Mock Data for Demo Mode
const mockStore = {
    settings: { shopName: 'متجر التجربة (تجريبي)', password: '123' },
    categories: [{ id: '1', name: 'خضروات' }, { id: '2', name: 'فواكه' }],
    products: [{ id: 'p1', name: 'تفاح', price: '1.500', category: 'فواكه' }],
    orders: []
};

// Global State
let categories = [];
let products = [];

// 1. Initial Load & Listeners
window.addEventListener('load', () => {
    loadSettings();
    listenToOrders();
    loadCategories();
    loadProducts();
});

// 2. Settings Management
async function loadSettings() {
    if (isDemoMode) {
        document.getElementById('displayShopName').innerText = mockStore.settings.shopName;
        document.getElementById('shopNameInput').value = mockStore.settings.shopName;
        return;
    }
    const docRef = doc(db, "settings", "admin");
    onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            document.getElementById('displayShopName').innerText = data.shopName || 'متجر البقالة';
            document.getElementById('shopNameInput').value = data.shopName || '';
        }
    });
}

window.updateShopName = async () => {
    const newName = document.getElementById('shopNameInput').value;
    if (!newName) return alert('أدخل اسم المحل');
    if (isDemoMode) {
        mockStore.settings.shopName = newName;
        document.getElementById('displayShopName').innerText = newName;
        return alert('تم التحديث (في وضع التجربة)');
    }
    await setDoc(doc(db, "settings", "admin"), { shopName: newName }, { merge: true });
    alert('تم تحديث اسم المحل بنجاح');
};

window.updateAdminPassword = async () => {
    const newPass = document.getElementById('newAdminPassword').value;
    if (!newPass) return alert('أدخل كلمة السر الجديدة');
    await setDoc(doc(db, "settings", "admin"), { password: newPass }, { merge: true });
    alert('تم تغيير كلمة السر بنجاح');
    document.getElementById('newAdminPassword').value = '';
};

// 3. Category Management
async function loadCategories() {
    if (isDemoMode) {
        renderCategories(mockStore.categories);
        return;
    }
    onSnapshot(collection(db, "categories"), (snapshot) => {
        const cats = [];
        snapshot.forEach(docSnap => cats.push({ id: docSnap.id, ...docSnap.data() }));
        renderCategories(cats);
    });
}

function renderCategories(cats) {
    const catList = document.getElementById('categoriesList');
    const catSelect = document.getElementById('pCategory');
    catList.innerHTML = '';
    catSelect.innerHTML = '<option value="">اختر القسم</option>';
    
    cats.forEach(cat => {
        const badge = document.createElement('div');
        badge.className = 'stat-card';
        badge.style.display = 'flex';
        badge.style.justifyContent = 'space-between';
        badge.style.alignItems = 'center';
        badge.style.width = '200px';
        badge.innerHTML = `
            <span>${cat.name}</span>
            <button onclick="deleteCategory('${cat.id}')" style="background:none; border:none; color:red; cursor:pointer;">
                <i class="fas fa-trash"></i>
            </button>
        `;
        catList.appendChild(badge);

        const opt = document.createElement('option');
        opt.value = cat.name;
        opt.innerText = cat.name;
        catSelect.appendChild(opt);
    });
}

window.addCategory = async () => {
    const name = document.getElementById('newCategoryName').value;
    if (!name) return;
    if (isDemoMode) {
        mockStore.categories.push({ id: Date.now().toString(), name });
        loadCategories();
        document.getElementById('newCategoryName').value = '';
        return;
    }
    await addDoc(collection(db, "categories"), { name });
    document.getElementById('newCategoryName').value = '';
};

window.deleteCategory = async (id) => {
    if (confirm('هل أنت متأكد من حذف هذا القسم؟')) {
        await deleteDoc(doc(db, "categories", id));
    }
};

// 4. Product Management
async function loadProducts() {
    if (isDemoMode) {
        renderProducts(mockStore.products);
        return;
    }
    onSnapshot(collection(db, "products"), (snapshot) => {
        const prods = [];
        snapshot.forEach(docSnap => prods.push({ id: docSnap.id, ...docSnap.data() }));
        renderProducts(prods);
    });
}

function renderProducts(prods) {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '';
    prods.forEach(p => {
        const card = document.createElement('div');
        card.className = 'stat-card animate-fade';
        card.innerHTML = `
            <img src="${p.image || 'https://via.placeholder.com/150'}" style="width:100%; border-radius:10px; height:120px; object-fit:cover; margin-bottom:1rem;">
            <div style="font-weight:bold;">${p.name}</div>
            <div style="color:var(--primary-color);">${p.price} ر.ع</div>
            <div style="font-size:0.8rem; color:var(--text-muted);">${p.category}</div>
            <button onclick="deleteProduct('${p.id}')" class="btn btn-danger" style="margin-top:1rem; padding: 0.5rem; width:100%;">حذف</button>
        `;
        grid.appendChild(card);
    });
}

window.saveProduct = async () => {
    const name = document.getElementById('pName').value;
    const price = document.getElementById('pPrice').value;
    const category = document.getElementById('pCategory').value;
    const image = document.getElementById('pImage').value;

    if (!name || !price || !category) return alert('أكمل البيانات');

    if (isDemoMode) {
        mockStore.products.push({ id: Date.now().toString(), name, price, category, image });
        loadProducts();
    } else {
        await addDoc(collection(db, "products"), { name, price, category, image });
    }
    window.closeModal();
    ['pName', 'pPrice', 'pImage'].forEach(id => document.getElementById(id).value = '');
};

window.deleteProduct = async (id) => {
    if (confirm('هل تريد حذف المنتج؟')) {
        await deleteDoc(doc(db, "products", id));
    }
};

// 5. Order Management
function listenToOrders() {
    if (isDemoMode) {
        renderOrders(mockStore.orders);
        return;
    }
    onSnapshot(collection(db, "orders"), (snapshot) => {
        const orders = [];
        snapshot.forEach(docSnap => orders.push({ id: docSnap.id, ...docSnap.data() }));
        renderOrders(orders);
    });
}

function renderOrders(orders) {
    const list = document.getElementById('ordersList');
    let pending = 0;
    let delivered = 0;
    list.innerHTML = '';

    orders.forEach(o => {
        if (o.status === 'delivered') delivered++; else pending++;

        const orderCard = document.createElement('div');
        orderCard.className = 'form-card';
        orderCard.style.maxWidth = '100%';
        orderCard.style.marginBottom = '1rem';
        orderCard.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                <div>
                    <h4 style="color:var(--primary-color);">طلب جديد من: ${o.customerName}</h4>
                    <p>رقم الهاتف: ${o.phone}</p>
                    <p>العنوان: ${o.address}</p>
                    <div style="margin: 1rem 0; padding: 0.5rem; background:#f0f4f0; border-radius:8px;">
                        <strong>الطلبات:</strong> ${o.items}
                    </div>
                </div>
                <div style="text-align:right;">
                    <div class="stat-label">الحالة</div>
                    <div style="font-weight:bold; color:${o.status === 'delivered' ? 'green' : 'orange'}">
                        ${o.status === 'delivered' ? 'تم التوصيل' : 'قيد الانتظار'}
                    </div>
                </div>
            </div>
            ${o.status !== 'delivered' ? `
                <div style="display:flex; gap:1rem; margin-top:1rem;">
                    <input type="text" id="time-${o.id}" placeholder="وقت التوصيل التقديري (مثلاً: 20 دقيقة)" style="flex:1;">
                    <button class="btn btn-accent" onclick="setDeliveryTime('${o.id}')">تحديد الوقت</button>
                    <button class="btn" onclick="markDelivered('${o.id}')">تم التوصيل ✅</button>
                </div>
            ` : `<p style="margin-top:1rem; color:green;">تم التوصيل بنجاح!</p>`}
        `;
        list.appendChild(orderCard);
    });

    document.getElementById('pendingCount').innerText = pending;
    document.getElementById('deliveredCount').innerText = delivered;
}

window.markDelivered = async (id) => {
    if (isDemoMode) {
        const o = mockStore.orders.find(item => item.id === id);
        if (o) o.status = 'delivered';
        listenToOrders();
        return;
    }
    await updateDoc(doc(db, "orders", id), { status: 'delivered' });
    alert('تم وضع علامة "تم التوصيل"');
};

window.setDeliveryTime = async (id) => {
    const time = document.getElementById(`time-${id}`).value;
    if (!time) return alert('أدخل الوقت أولاً');
    if (isDemoMode) {
        const o = mockStore.orders.find(item => item.id === id);
        if (o) o.deliveryTime = time;
        alert('تم التحديث (تجريبي)');
        return;
    }
    await updateDoc(doc(db, "orders", id), { deliveryTime: time });
    alert('تم تحديث وقت التوصيل للزبون');
};
