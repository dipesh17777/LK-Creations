document.addEventListener('DOMContentLoaded', () => {
    const navLinks = document.querySelectorAll('.admin-nav a[data-target]');
    const sections = document.querySelectorAll('.admin-section');

    navLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navLinks.forEach((l) => l.classList.remove('active'));
            sections.forEach((s) => s.classList.remove('active'));

            link.classList.add('active');
            const target = document.getElementById(link.getAttribute('data-target'));
            if (target) {
                target.classList.add('active');
            }
        });
    });

    renderAdminProducts();
    renderAdminUsers();
    renderAdminOrders();
    updateDashboardStats();

    const modal = document.getElementById('product-modal');
    document.getElementById('add-product-btn').addEventListener('click', () => modal.classList.remove('hidden'));
    document.getElementById('close-product-modal').addEventListener('click', () => modal.classList.add('hidden'));

    document.getElementById('add-product-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const products = JSON.parse(localStorage.getItem('products')) || [];

        const newProduct = {
            id: Date.now(),
            name: document.getElementById('prod-name').value,
            price: parseFloat(document.getElementById('prod-price').value),
            image: document.getElementById('prod-image').value || 'product_1.png',
            discount: document.getElementById('prod-discount').checked
        };

        products.push(newProduct);
        localStorage.setItem('products', JSON.stringify(products));

        renderAdminProducts();
        modal.classList.add('hidden');
        e.target.reset();
    });
});

function renderAdminProducts() {
    const products = JSON.parse(localStorage.getItem('products')) || [];
    const container = document.getElementById('admin-product-list');
    if (!container) return;

    container.innerHTML = '';

    products.forEach((p, index) => {
        const priceStr = p.discount ? `<span style="text-decoration:line-through">₹${p.price}</span> ₹${(p.price * 0.2).toFixed(2)}` : `₹${p.price}`;
        container.innerHTML += `
            <tr>
                <td>#${p.id}</td>
                <td><img src="assets/images/${p.image}" alt=""></td>
                <td>${p.name}</td>
                <td>${priceStr}</td>
                <td>${p.discount ? '<span class="badge" style="position:static">80% OFF</span>' : '-'}</td>
                <td>
                    <button class="icon-btn" onclick="deleteProduct(${index})"><i data-lucide="trash-2"></i></button>
                </td>
            </tr>
        `;
    });
    lucide.createIcons();
}

window.deleteProduct = function (index) {
    if (confirm('Delete this product?')) {
        const products = JSON.parse(localStorage.getItem('products')) || [];
        products.splice(index, 1);
        localStorage.setItem('products', JSON.stringify(products));
        renderAdminProducts();
    }
}

function renderAdminUsers() {
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const container = document.getElementById('admin-user-list');
    const statUsers = document.getElementById('stat-users');
    if (!container) return;

    if (statUsers) {
        statUsers.innerText = users.length;
    }
    container.innerHTML = '';

    users.forEach((u) => {
        container.innerHTML += `
            <tr>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td><span style="background:#E0F2FE; color:#0369A1; padding: 3px 8px; border-radius: 12px; font-size:0.8rem;">${u.role}</span></td>
                <td>${u.joinDate || 'N/A'}</td>
            </tr>
        `;
    });
}

function renderAdminOrders() {
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    const container = document.getElementById('admin-order-list');
    if (!container) return;

    if (orders.length === 0) {
        container.innerHTML = '<div class="empty-state">No purchases have been made yet.</div>';
        return;
    }

    container.innerHTML = orders.slice(0, 8).map((order) => `
        <div class="order-card">
            <div class="order-meta">
                <span>#${order.id}</span>
                <span class="status-badge">✓ ${order.status}</span>
            </div>
            <div class="order-meta">
                <span>${order.customerName} • ${order.customerEmail}</span>
                <strong>₹${order.total.toFixed(2)}</strong>
            </div>
            <div class="order-summary">${order.items.map((item) => `${item.quantity}× ${item.name}`).join(', ')}</div>
            <div class="order-meta">
                <span>${order.createdAt}</span>
            </div>
        </div>
    `).join('');
}

function updateDashboardStats() {
    const orders = JSON.parse(localStorage.getItem('orders')) || [];
    const totalSales = orders.reduce((sum, order) => sum + order.total, 0);

    const salesElement = document.getElementById('stat-sales');
    const ordersElement = document.getElementById('stat-orders');
    const recentActivity = document.getElementById('recent-activity-list');

    if (salesElement) {
        salesElement.innerText = `₹${totalSales.toFixed(2)}`;
    }
    if (ordersElement) {
        ordersElement.innerText = orders.length;
    }
    if (recentActivity) {
        recentActivity.innerHTML = orders.length === 0
            ? 'No recent activity yet. Store is ready.'
            : orders.slice(0, 3).map((order) => `<div class="order-card"><strong>${order.customerName}</strong> purchased ${order.items.length} item(s) for ₹${order.total.toFixed(2)}.</div>`).join('');
    }
}
