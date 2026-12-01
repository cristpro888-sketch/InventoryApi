const API_URL = "http://localhost:5176/api";

// Estado en memoria para filtrado rápido
let allProducts = [];

// Elementos principales
const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");
const authForm = document.getElementById("auth-form");
const btnRegister = document.getElementById("btn-register");
const btnLogout = document.getElementById("btn-logout");
const authMessage = document.getElementById("auth-message");
const currentUserLabel = document.getElementById("current-user-label");

// Formularios y tablas
const productForm = document.getElementById("product-form");
const formTitle = document.getElementById("form-title");
const btnCancelEdit = document.getElementById("btn-cancel-edit");
const searchProductInput = document.getElementById("search-product");
const productsTableBody = document.getElementById("products-table-body");
const lowStockTableBody = document.getElementById("low-stock-table-body");

const movementForm = document.getElementById("movement-form");
const movProductSelect = document.getElementById("mov-product");
const movementsTableBody = document.getElementById("movements-table-body");

// Inicialización
document.addEventListener("DOMContentLoaded", () => {
    setupNavigation();
    const token = localStorage.getItem("jwt_token");
    if (token) {
        showDashboard();
    }
});

// Sistema de notificaciones flotantes (Toast)
function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3500);
}

// Navegación entre vistas del menú lateral
function setupNavigation() {
    const navButtons = document.querySelectorAll(".nav-item");
    const views = document.querySelectorAll(".view-section");

    navButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            navButtons.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");

            const targetView = btn.getAttribute("data-view");
            views.forEach((view) => {
                if (view.id === targetView) {
                    view.classList.remove("hidden");
                } else {
                    view.classList.add("hidden");
                }
            });
        });
    });
}

// Iniciar Sesión
authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            authMessage.textContent = data.message || "Credenciales incorrectas.";
            authMessage.style.color = "#dc2626";
            return;
        }

        localStorage.setItem("jwt_token", data.token);
        localStorage.setItem("active_user", username);
        authForm.reset();
        showDashboard();
        showToast(`Bienvenido, ${username}`);
    } catch (error) {
        authMessage.textContent = "Error de conexión con el servidor.";
        authMessage.style.color = "#dc2626";
    }
});

// Registrar Usuario
btnRegister.addEventListener("click", async () => {
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    if (username.length < 4 || password.length < 6) {
        authMessage.textContent = "Usuario mín. 4 caracteres y contraseña mín. 6.";
        authMessage.style.color = "#dc2626";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            authMessage.textContent = data.message || "Error al registrar usuario.";
            authMessage.style.color = "#dc2626";
            return;
        }

        authMessage.textContent = "Cuenta creada. Ya puedes iniciar sesión.";
        authMessage.style.color = "#16a34a";
    } catch (error) {
        authMessage.textContent = "Error de conexión con el servidor.";
        authMessage.style.color = "#dc2626";
    }
});

// Cerrar Sesión
btnLogout.addEventListener("click", () => {
    localStorage.removeItem("jwt_token");
    localStorage.removeItem("active_user");
    dashboardSection.classList.add("hidden");
    authSection.classList.remove("hidden");
    authMessage.textContent = "";
});

// Mostrar Panel y Cargar Datos
function showDashboard() {
    authSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    const savedUser = localStorage.getItem("active_user") || "Usuario activo";
    currentUserLabel.textContent = `Sesión: ${savedUser}`;
    loadProducts();
    loadMovements();
}

// Cargar Productos desde el Backend
async function loadProducts() {
    const token = localStorage.getItem("jwt_token");

    try {
        const response = await fetch(`${API_URL}/products`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (response.status === 401) {
            btnLogout.click();
            return;
        }

        allProducts = await response.json();
        renderProducts(allProducts);
        populateProductSelect(allProducts);
        updateOverviewMetrics(allProducts);
    } catch (error) {
        showToast("Error al obtener productos", "error");
    }
}

// Actualizar Tarjetas KPI y Tabla de Stock Crítico
function updateOverviewMetrics(products) {
    const totalProducts = products.length;
    const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
    const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);
    const lowStockProducts = products.filter((p) => p.stock < 10);

    document.getElementById("kpi-total-products").textContent = totalProducts;
    document.getElementById("kpi-total-units").textContent = totalUnits;
    document.getElementById("kpi-total-value").textContent = `S/. ${totalValue.toFixed(2)}`;
    document.getElementById("kpi-low-stock").textContent = lowStockProducts.length;

    lowStockTableBody.innerHTML = "";
    if (lowStockProducts.length === 0) {
        lowStockTableBody.innerHTML = `<tr><td colspan="3">Todo el inventario cuenta con stock óptimo.</td></tr>`;
        return;
    }

    lowStockProducts.forEach((p) => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${p.name}</td>
            <td><strong>${p.stock} und.</strong></td>
            <td><span class="badge-danger">Reposición urgente</span></td>
        `;
        lowStockTableBody.appendChild(row);
    });
}

// Filtro de búsqueda en vivo
searchProductInput.addEventListener("input", (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = allProducts.filter((p) =>
        p.name.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term)
    );
    renderProducts(filtered);
});

// Dibujar Tabla de Productos
function renderProducts(products) {
    productsTableBody.innerHTML = "";

    products.forEach((p) => {
        const stockBadge = p.stock < 10
            ? `<span class="badge-danger">${p.stock}</span>`
            : `<span class="badge-ok">${p.stock}</span>`;

        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${p.id}</td>
            <td>${p.name}</td>
            <td>${p.description}</td>
            <td>S/. ${Number(p.price).toFixed(2)}</td>
            <td>${stockBadge}</td>
            <td>
                <button class="btn-edit" onclick="editProduct(${p.id}, '${p.name}', '${p.description}', ${p.price}, ${p.stock})">Editar</button>
                <button class="btn-delete" onclick="deleteProduct(${p.id})">Eliminar</button>
            </td>
        `;
        productsTableBody.appendChild(row);
    });
}

// Llenar selector de productos en Kardex
function populateProductSelect(products) {
    movProductSelect.innerHTML = '<option value="">Selecciona un producto...</option>';
    products.forEach((p) => {
        const option = document.createElement("option");
        option.value = p.id;
        option.textContent = `${p.name} (Stock actual: ${p.stock})`;
        movProductSelect.appendChild(option);
    });
}

// Guardar o Editar Producto
productForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("jwt_token");
    const id = document.getElementById("product-id").value;

    const productData = {
        name: document.getElementById("prod-name").value.trim(),
        description: document.getElementById("prod-desc").value.trim(),
        price: parseFloat(document.getElementById("prod-price").value),
        stock: parseInt(document.getElementById("prod-stock").value)
    };

    const method = id ? "PUT" : "POST";
    const url = id ? `${API_URL}/products/${id}` : `${API_URL}/products`;

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(productData)
        });

        if (response.ok) {
            showToast(id ? "Producto actualizado correctamente" : "Producto registrado en inventario");
            resetProductForm();
            loadProducts();
        } else {
            showToast("Verifica los datos ingresados (precio y stock positivos)", "error");
        }
    } catch (error) {
        showToast("Error de conexión al guardar", "error");
    }
});

window.editProduct = (id, name, description, price, stock) => {
    document.getElementById("product-id").value = id;
    document.getElementById("prod-name").value = name;
    document.getElementById("prod-desc").value = description;
    document.getElementById("prod-price").value = price;
    document.getElementById("prod-stock").value = stock;

    formTitle.textContent = `Editando Producto #${id}`;
    btnCancelEdit.classList.remove("hidden");
};

btnCancelEdit.addEventListener("click", resetProductForm);

function resetProductForm() {
    productForm.reset();
    document.getElementById("product-id").value = "";
    formTitle.textContent = "Registrar Nuevo Producto";
    btnCancelEdit.classList.add("hidden");
}

// Eliminar Producto
window.deleteProduct = async (id) => {
    if (!confirm("¿Confirmas la eliminación permanente de este producto?")) return;

    const token = localStorage.getItem("jwt_token");

    try {
        const response = await fetch(`${API_URL}/products/${id}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (response.ok) {
            showToast("Producto eliminado");
            loadProducts();
            loadMovements();
        }
    } catch (error) {
        showToast("No se pudo eliminar el producto", "error");
    }
};

// Registrar Movimiento Kardex
movementForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("jwt_token");

    const movementData = {
        productId: parseInt(movProductSelect.value),
        type: document.getElementById("mov-type").value,
        quantity: parseInt(document.getElementById("mov-quantity").value),
        reason: document.getElementById("mov-reason").value.trim()
    };

    try {
        const response = await fetch(`${API_URL}/movements`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(movementData)
        });

        const data = await response.json();

        if (!response.ok) {
            showToast(data.message || "Error al registrar movimiento", "error");
            return;
        }

        showToast(data.message);
        movementForm.reset();
        loadProducts();
        loadMovements();
    } catch (error) {
        showToast("Error de conexión con el servidor", "error");
    }
});

// Cargar Historial de Movimientos
async function loadMovements() {
    const token = localStorage.getItem("jwt_token");

    try {
        const response = await fetch(`${API_URL}/movements`, {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (!response.ok) return;

        const movements = await response.json();
        renderMovements(movements);
    } catch (error) {
        console.error("Error cargando historial:", error);
    }
}

function renderMovements(movements) {
    movementsTableBody.innerHTML = "";

    movements.forEach((m) => {
        const dateFormatted = new Date(m.createdAt).toLocaleString("es-PE");
        const typeLabel = m.type === "IN" ? "ENTRADA (+)" : "SALIDA (-)";
        const typeColor = m.type === "IN" ? "#16a34a" : "#dc2626";

        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${m.id}</td>
            <td>${dateFormatted}</td>
            <td>${m.productName}</td>
            <td style="color: ${typeColor}; font-weight: bold;">${typeLabel}</td>
            <td>${m.quantity}</td>
            <td>${m.reason}</td>
            <td>${m.username}</td>
        `;
        movementsTableBody.appendChild(row);
    });
}