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
    { id: 10, name: "AuraSun Glow Oil SPF 40", price: 48.00, image: "product_10.png", discount: false },
    { id: 11, name: "Custom Printed Paper Bags", price: 18.00, image: "product_5.png", discount: false },
    { id: 12, name: "Eco-Friendly Tote Bags", price: 22.00, image: "product_6.png", discount: true },
    { id: 13, name: "Promotional Gift Bags", price: 26.00, image: "product_7.png", discount: false },
    { id: 14, name: "Luxury Event Bags", price: 30.00, image: "product_8.png", discount: false }
];

async function initializeStorage() {
    const storedProducts = readLegacyValue('products') || [];
    const existingProducts = storedProducts.length ? storedProducts : initialProducts;
    const mergedProducts = [...existingProducts];
    let hasNewProducts = false;

    initialProducts.forEach((defaultProduct) => {
        if (!mergedProducts.some((product) => product.id === defaultProduct.id)) {
            mergedProducts.push(defaultProduct);
            hasNewProducts = true;
        }
    });

    if (!storedProducts.length || hasNewProducts) {
        await setStoredValue('products', mergedProducts);
        localStorage.setItem('products', JSON.stringify(mergedProducts));
    }

    const users = await getStoredValue('users', readLegacyValue('users') || []);
    if (users && !users.length) {
        await setStoredValue('users', []);
        localStorage.setItem('users', JSON.stringify([]));
    }

    const cart = await getStoredValue('cart', readLegacyValue('cart') || []);
    if (cart !== null) {
        await setStoredValue('cart', cart);
        localStorage.setItem('cart', JSON.stringify(cart));
    }

    const orders = await getStoredValue('orders', readLegacyValue('orders') || []);
    if (orders !== null) {
        await setStoredValue('orders', orders);
        localStorage.setItem('orders', JSON.stringify(orders));
    }

    const currentUserValue = await getStoredValue('currentUser', readLegacyValue('currentUser'));
    if (currentUserValue) {
        localStorage.setItem('currentUser', JSON.stringify(currentUserValue));
    }
}

initializeStorage();

let currentUser = readLegacyValue('currentUser');

function getCart() {
    return JSON.parse(localStorage.getItem('cart')) || [];
}

function saveCart(cart) {
    localStorage.setItem('cart', JSON.stringify(cart));
    setStoredValue('cart', cart);
}

function getOrders() {
    return JSON.parse(localStorage.getItem('orders')) || [];
}

function saveOrders(orders) {
    localStorage.setItem('orders', JSON.stringify(orders));
    setStoredValue('orders', orders);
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

async function syncCurrentUser(user) {
    currentUser = user;
    if (user) {
        localStorage.setItem('currentUser', JSON.stringify(user));
        await setStoredValue('currentUser', user);
    } else {
        localStorage.removeItem('currentUser');
        await removeStoredValue('currentUser');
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

    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-password').value;

        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Registration failed');
            }

            await syncCurrentUser(data);
            setupAuthUI();
            authModal.classList.add('hidden');
            setAuthMessage('Account created successfully.', false);
        } catch (error) {
            setAuthMessage(error.message || 'Registration failed.');
        }
    });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            if (data.role === 'admin') {
                await syncCurrentUser(data);
                window.location.href = 'admin.html';
                return;
            }

            await syncCurrentUser(data);
            setupAuthUI();
            authModal.classList.add('hidden');
            setAuthMessage('Signed in successfully.', false);
        } catch (error) {
            setAuthMessage(error.message || 'Invalid credentials!');
        }
    });

    document.getElementById('logout-btn').addEventListener('click', () => {
        syncCurrentUser(null).then(() => {
            setupAuthUI();
            renderUserOrders();
            profileModal.classList.add('hidden');
        });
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

function setAuthMessage(message, isSuccess = false) {
    const messageElement = document.getElementById('auth-message');
    if (!messageElement) return;
    messageElement.innerText = message;
    messageElement.style.color = isSuccess ? '#166534' : '#EF4444';
}

async function renderProducts() {
    try {
        const response = await fetch('/api/products');
        const products = await response.json();
        const container = document.getElementById('product-list');
        if (!container) return;

        container.innerHTML = '';

        localStorage.setItem('products', JSON.stringify(products));
        setStoredValue('products', products);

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
    } catch (error) {
        console.error('Failed to load products:', error);
    }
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

async function finalizeOrder() {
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

    try {
        await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customerName: currentUser.name,
                customerEmail: currentUser.email,
                items: cart.map((item) => ({ name: item.name, quantity: item.quantity, price: item.discount ? item.price * 0.2 : item.price })),
                total: Number(total.toFixed(2)),
                createdAt: new Date().toLocaleString(),
                status: 'Completed'
            })
        });
    } catch (error) {
        console.warn('Order sync failed:', error);
    }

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
