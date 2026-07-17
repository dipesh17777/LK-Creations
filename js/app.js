const initialProducts = [
    { id: 1, name: "Customise Printed Bags", price: 35.00, image: "product_1.png", discount: false },
    { id: 2, name: "SolarShield Spray Sunscreen", price: 28.00, image: "product_2.png", discount: true },
    { id: 3, name: "AuraSun Kids Sunscreen Tube", price: 25.00, image: "product_3.png", discount: false },
    { id: 4, name: "Sensitive Skin Face Sunscreen", price: 42.00, image: "product_4.png", discount: false },
    { id: 5, name: "AuraSun Sport Sunscreen Stick", price: 22.00, image: "product_5.png", discount: false },
    { id: 6, name: "After Sun Aloe Vera Gel", price: 18.00, image: "product_6.png", discount: true },
    { id: 7, name: "Tinted Mineral Sunscreen", price: 45.00, image: "product_7.png", discount: false },
    { id: 8, name: "AuraSun Lip Balm SPF 30", price: 12.00, image: "product_8.png", discount: false },
    { id: 9, name: "Travel Size Sunscreen Set", price: 30.00, image: "product_9.png", discount: true },
    { id: 10, name: "AuraSun Glow Oil SPF 40", price: 48.00, image: "product_10.png", discount: false }
];

function initializeStorage() {
    if (!localStorage.getItem('products')) {
        localStorage.setItem('products', JSON.stringify(initialProducts));
    }
    if (!localStorage.getItem('users')) {
        localStorage.setItem('users', JSON.stringify([]));
    }
    if (!localStorage.getItem('cart')) {
        localStorage.setItem('cart', JSON.stringify([]));
    }
    if (!localStorage.getItem('orders')) {
        localStorage.setItem('orders', JSON.stringify([]));
    }
}

initializeStorage();

let currentUser = JSON.parse(localStorage.getItem('currentUser'));

function getCart() {
    return JSON.parse(localStorage.getItem('cart')) || [];
}

function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function getOrders() {
    return JSON.parse(localStorage.getItem('orders')) || [];
}

function saveOrders(orders) {
    localStorage.setItem('orders', JSON.stringify(orders));
}

function getDiscountedPrice(product) {
    return product.discount ? (product.price * 0.2).toFixed(2) : product.price.toFixed(2);
}

function showMiniFeedback() {
    const cartIcon = document.querySelector('#cart-btn');
    if (cartIcon) {
        cartIcon.style.transform = 'scale(1.2)';
        setTimeout(() => cartIcon.style.transform = 'scale(1)', 200);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    renderProducts();
    updateCartCount();
    setupAuthUI();
    renderUserOrders();

    const authModal = document.getElementById('auth-modal');
    const cartModal = document.getElementById('cart-modal');
    const paymentModal = document.getElementById('payment-modal');
    const profileModal = document.getElementById('profile-modal');

    document.getElementById('auth-btn').addEventListener('click', () => {
        if (currentUser) {
            document.getElementById('user-name-display').innerText = currentUser.name;
            renderUserOrders();
            profileModal.classList.remove('hidden');
        } else {
            authModal.classList.remove('hidden');
            document.getElementById('tab-login').click();
        }
    });

    const menuBtn = document.getElementById('menu-btn');
    const dropdownMenu = document.getElementById('dropdown-menu');
    if (menuBtn) {
        menuBtn.addEventListener('click', () => {
            dropdownMenu.classList.toggle('hidden');
        });
    }

    const adminLoginBtn = document.getElementById('admin-login-btn');
    if (adminLoginBtn) {
        adminLoginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            dropdownMenu.classList.add('hidden');
            authModal.classList.remove('hidden');
            document.getElementById('tab-login').click();
            document.getElementById('auth-message').innerText = 'Admin Login Required (admin@aurasun.com / admin)';
        });
    }

    document.getElementById('cart-btn').addEventListener('click', () => {
        renderCart();
        cartModal.classList.remove('hidden');
    });

    document.getElementById('close-auth').addEventListener('click', () => authModal.classList.add('hidden'));
    document.getElementById('close-cart').addEventListener('click', () => cartModal.classList.add('hidden'));
    document.getElementById('close-payment').addEventListener('click', () => paymentModal.classList.add('hidden'));
    document.getElementById('close-profile').addEventListener('click', () => profileModal.classList.add('hidden'));

    document.getElementById('tab-login').addEventListener('click', (e) => {
        e.target.classList.add('active');
        document.getElementById('tab-register').classList.remove('active');
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('register-form').classList.add('hidden');
        document.getElementById('auth-message').innerText = '';
    });

    document.getElementById('tab-register').addEventListener('click', (e) => {
        e.target.classList.add('active');
        document.getElementById('tab-login').classList.remove('active');
        document.getElementById('register-form').classList.remove('hidden');
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('auth-message').innerText = '';
    });

    document.getElementById('register-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;

        const users = JSON.parse(localStorage.getItem('users')) || [];
        if (users.find((u) => u.email === email)) {
            document.getElementById('auth-message').innerText = 'Email already exists!';
            return;
        }

        const newUser = { name, email, password, role: 'customer', joinDate: new Date().toLocaleDateString() };
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));

        currentUser = newUser;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        setupAuthUI();
        authModal.classList.add('hidden');
    });

    document.getElementById('login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        const users = JSON.parse(localStorage.getItem('users')) || [];
        const user = users.find((u) => u.email === email && u.password === password);

        if (email === 'admin@aurasun.com' && password === 'admin') {
            window.location.href = 'admin.html';
            return;
        }

        if (user) {
            currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            setupAuthUI();
            authModal.classList.add('hidden');
        } else {
            document.getElementById('auth-message').innerText = 'Invalid credentials!';
        }
    });

    document.getElementById('logout-btn').addEventListener('click', () => {
        currentUser = null;
        localStorage.removeItem('currentUser');
        setupAuthUI();
        renderUserOrders();
        profileModal.classList.add('hidden');
    });

    document.getElementById('checkout-btn').addEventListener('click', openPaymentModal);
    document.getElementById('clear-cart-btn').addEventListener('click', () => {
        saveCart([]);
        renderCart();
        updateCartCount();
    });
    document.getElementById('confirm-payment-btn').addEventListener('click', finalizeOrder);
});

function setupAuthUI() {
    const authBtnIcon = document.querySelector('#auth-btn i');
    if (authBtnIcon) {
        authBtnIcon.style.color = currentUser ? 'var(--primary)' : 'var(--text-dark)';
    }
}

function renderProducts() {
    const products = JSON.parse(localStorage.getItem('products')) || [];
    const container = document.getElementById('product-list');
    if (!container) return;

    container.innerHTML = '';

    products.forEach((p) => {
        const discountedPrice = getDiscountedPrice(p);

        container.innerHTML += `
            <div class="product-card">
                ${p.discount ? '<div class="badge-discount">80% OFF</div>' : ''}
                <div class="product-img-wrapper">
                    <img src="assets/images/${p.image}" alt="${p.name}">
                </div>
                <div class="product-info">
                    <h3 class="product-title">${p.name}</h3>
                    <div class="product-price">
                        ₹${discountedPrice}
                        ${p.discount ? `<span class="old-price">₹${p.price.toFixed(2)}</span>` : ''}
                    </div>
                    <button class="btn btn-primary full-width" onclick="addToCart(${p.id})">
                        <i data-lucide="shopping-cart"></i> Buy Now
                    </button>
                </div>
            </div>
        `;
    });
    lucide.createIcons();
}

window.addToCart = function(id) {
    if (!currentUser) {
        document.getElementById('auth-modal').classList.remove('hidden');
        document.getElementById('tab-register').click();
        document.getElementById('auth-message').innerText = 'Please sign up or log in to buy products.';
        return;
    }

    const products = JSON.parse(localStorage.getItem('products')) || [];
    const cart = getCart();
    const product = products.find((p) => p.id === id);

    if (!product) return;

    const existing = cart.find((item) => item.id === id);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    saveCart(cart);
    updateCartCount();
    showMiniFeedback();
    renderCart();
    document.getElementById('cart-modal').classList.remove('hidden');
}

function updateCartCount() {
    const cart = getCart();
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    const countElement = document.getElementById('cart-count');
    if (countElement) {
        countElement.innerText = count;
    }
}

function renderCart() {
    const cart = getCart();
    const container = document.getElementById('cart-items');
    if (!container) return;

    let total = 0;
    container.innerHTML = '';

    if (cart.length === 0) {
        container.innerHTML = '<p>Your cart is empty.</p>';
        document.getElementById('cart-total').innerText = '0.00';
        return;
    }

    cart.forEach((item, index) => {
        const itemPrice = item.discount ? (item.price * 0.2) : item.price;
        total += itemPrice * item.quantity;
        container.innerHTML += `
            <div class="cart-item">
                <img src="assets/images/${item.image}" alt="${item.name}">
                <div class="cart-item-info">
                    <div class="cart-item-title">${item.name}</div>
                    <div>₹${itemPrice.toFixed(2)} x ${item.quantity}</div>
                </div>
                <button class="icon-btn" onclick="removeFromCart(${index})">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
    });

    document.getElementById('cart-total').innerText = total.toFixed(2);
    lucide.createIcons();
}

function openPaymentModal() {
    const cart = getCart();
    const cartModal = document.getElementById('cart-modal');
    const paymentModal = document.getElementById('payment-modal');
    const authModal = document.getElementById('auth-modal');

    if (!currentUser) {
        cartModal.classList.add('hidden');
        authModal.classList.remove('hidden');
        document.getElementById('auth-message').innerText = 'Please login to checkout.';
        return;
    }

    if (cart.length === 0) {
        document.getElementById('cart-total').innerText = '0.00';
        return;
    }

    const total = cart.reduce((sum, item) => {
        const price = item.discount ? item.price * 0.2 : item.price;
        return sum + price * item.quantity;
    }, 0);

    document.getElementById('payment-total').innerText = total.toFixed(2);
    cartModal.classList.add('hidden');
    paymentModal.classList.remove('hidden');
}

function finalizeOrder() {
    const cart = getCart();
    const paymentModal = document.getElementById('payment-modal');
    const cartModal = document.getElementById('cart-modal');
    const authModal = document.getElementById('auth-modal');

    if (!currentUser) {
        paymentModal.classList.add('hidden');
        cartModal.classList.add('hidden');
        authModal.classList.remove('hidden');
        document.getElementById('auth-message').innerText = 'Please login to checkout.';
        return;
    }

    if (cart.length === 0) {
        document.getElementById('cart-total').innerText = '0.00';
        paymentModal.classList.add('hidden');
        return;
    }

    const total = cart.reduce((sum, item) => {
        const price = item.discount ? item.price * 0.2 : item.price;
        return sum + price * item.quantity;
    }, 0);

    const order = {
        id: Date.now(),
        customerName: currentUser.name,
        customerEmail: currentUser.email,
        items: cart.map((item) => ({ name: item.name, quantity: item.quantity, price: item.discount ? item.price * 0.2 : item.price })),
        total: Number(total.toFixed(2)),
        createdAt: new Date().toLocaleString(),
        status: 'Completed'
    };

    const orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);

    saveCart([]);
    renderCart();
    updateCartCount();
    renderUserOrders();
    paymentModal.classList.add('hidden');
    alert(`Order placed successfully! Total: ₹${total.toFixed(2)}`);
}

function renderUserOrders() {
    const container = document.getElementById('user-orders');
    if (!container) return;

    if (!currentUser) {
        container.innerHTML = '<p class="message">Login to see your purchases.</p>';
        return;
    }

    const orders = getOrders().filter((order) => order.customerEmail === currentUser.email);
    if (orders.length === 0) {
        container.innerHTML = '<div class="empty-state">No purchases yet.</div>';
        return;
    }

    container.innerHTML = orders.slice(0, 3).map((order) => `
        <div class="order-card">
            <div class="order-meta">
                <span>#${order.id}</span>
                <span class="status-badge">✓ Completed</span>
            </div>
            <div class="order-meta">
                <span>${order.createdAt}</span>
                <strong>₹${order.total.toFixed(2)}</strong>
            </div>
            <div class="order-summary">${order.items.map((item) => `${item.quantity}× ${item.name}`).join(', ')}</div>
        </div>
    `).join('');
}

window.removeFromCart = function(index) {
    const cart = getCart();
    cart.splice(index, 1);
    saveCart(cart);
    renderCart();
    updateCartCount();
}
