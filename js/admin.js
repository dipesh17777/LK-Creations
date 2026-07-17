document.addEventListener('DOMContentLoaded', async () => {
    await initializeAdminStorage();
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

    await renderAdminProducts();
    await renderAdminUsers();
    await renderAdminOrders();
    updateDashboardStats();

    const modal = document.getElementById('product-modal');
    document.getElementById('add-product-btn').addEventListener('click', () => {
        document.getElementById('product-modal-title').innerText = 'Add New Product';
        document.getElementById('add-product-form').reset();
        document.getElementById('prod-id').value = '';
        modal.classList.remove('hidden');
    });
    document.getElementById('close-product-modal').addEventListener('click', () => modal.classList.add('hidden'));

    document.getElementById('add-product-form').addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = document.getElementById('prod-id').value;
        const payload = {
            name: document.getElementById('prod-name').value,
            price: parseFloat(document.getElementById('prod-price').value),
            image: document.getElementById('prod-image').value || 'product_1.png',
            discount: document.getElementById('prod-discount').checked
        };

        try {
            const response = id
                ? await fetch(`http://localhost:3000/api/products/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                })
                : await fetch('http://localhost:3000/api/products', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

            if (response.ok) {
                await renderAdminProducts();
                modal.classList.add('hidden');
                e.target.reset();
            }
        } catch (error) {
            console.error('Failed to save product:', error);
        }
    });
});

async function initializeAdminStorage() {
    const storedProducts = readLegacyValue('products') || [];
    if (storedProducts.length) {
        localStorage.setItem('products', JSON.stringify(storedProducts));
        await setStoredValue('products', storedProducts);
    }

    const storedUsers = readLegacyValue('users') || [];
    if (storedUsers.length) {
        localStorage.setItem('users', JSON.stringify(storedUsers));
        await setStoredValue('users', storedUsers);
    }

    const storedOrders = readLegacyValue('orders') || [];
    if (storedOrders.length) {
        localStorage.setItem('orders', JSON.stringify(storedOrders));
        await setStoredValue('orders', storedOrders);
    }
}

async function renderAdminProducts() {
    try {
        const response = await fetch('http://localhost:3000/api/products');
        const products = await response.json();
        const container = document.getElementById('admin-product-list');
        if (!container) return;

        container.innerHTML = '';

        products.forEach((p) => {
            const priceStr = p.discount ? `<span style="text-decoration:line-through">₹${p.price}</span> ₹${(p.price * 0.2).toFixed(2)}` : `₹${p.price}`;
            container.innerHTML += `
                <tr>
                    <td>#${p.id}</td>
                    <td><img src="assets/images/${p.image}" alt=""></td>
                    <td>${p.name}</td>
                    <td>${priceStr}</td>
                    <td>${p.discount ? '<span class="badge" style="position:static">80% OFF</span>' : '-'}</td>
                    <td>
                        <button class="icon-btn" onclick="editProduct(${JSON.stringify(p)})"><i data-lucide="pencil"></i></button>
                        <button class="icon-btn" onclick="deleteProduct(${p.id})"><i data-lucide="trash-2"></i></button>
                    </td>
                </tr>
            `;
        });
        lucide.createIcons();
    } catch (error) {
        console.error('Failed to load products for admin:', error);
    }
}

window.editProduct = function (product) {
    document.getElementById('product-modal-title').innerText = 'Edit Product';
    document.getElementById('prod-id').value = product.id;
    document.getElementById('prod-name').value = product.name;
    document.getElementById('prod-price').value = product.price;
    document.getElementById('prod-image').value = product.image;
    document.getElementById('prod-discount').checked = !!product.discount;
    document.getElementById('product-modal').classList.remove('hidden');
}

window.deleteProduct = function (id) {
    if (confirm('Delete this product?')) {
        fetch(`http://localhost:3000/api/products/${id}`, { method: 'DELETE' })
            .then(() => renderAdminProducts())
            .catch((error) => console.error('Delete failed:', error));
    }
}

async function renderAdminUsers() {
    try {
        const response = await fetch('http://localhost:3000/api/users');
        const users = await response.json();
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
                    <td>${u.join_date || 'N/A'}</td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Failed to load users:', error);
    }
}

async function renderAdminOrders() {
    try {
        const response = await fetch('http://localhost:3000/api/orders');
        const orders = await response.json();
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
                    <span>${order.customer_name} • ${order.customer_email}</span>
                    <strong>₹${Number(order.total).toFixed(2)}</strong>
                </div>
                <div class="order-summary">${JSON.parse(order.items).map((item) => `${item.quantity}× ${item.name}`).join(', ')}</div>
                <div class="order-meta">
                    <span>${order.created_at}</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Failed to load orders:', error);
    }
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
