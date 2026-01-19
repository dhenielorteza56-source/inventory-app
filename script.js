// --- CONFIGURATION ---
const API_URL = "https://script.google.com/macros/s/AKfycbwAPe0eivWxSyBBjJ5_dnrWcaY4laGCJvHqgvb68QKqC0qY8IRRWAjPitJjLwJ_ptssEQ/exec"; // PASTE YOUR URL HERE

// --- STATE ---
let isAdmin = false;
let currentCategory = 'Instruments';
let inventoryData = [];
let searchText = "";
let sortOption = "name"; 
let currentEditId = null; // Tracks if we are editing

// Condition Ranking (Updated)
const conditionRank = {
    "Excellent": 4,
    "Good": 3,
    "Fair": 2,
    "Bad": 1
};

// --- SOUND FX ---

const clickAudio = document.getElementById('click-sound');
function playClick() {
    if(clickAudio) {
        clickAudio.currentTime = 0;
        clickAudio.play().catch(e => console.log("Audio play failed:", e));
    }
}

// --- INIT ---
window.onload = function() {
    runTypewriter();
    document.querySelectorAll('.sound-btn').forEach(btn => {
        btn.addEventListener('click', playClick);
    });

    // Borrow Toggle Listener
    document.getElementById('item-borrowed').addEventListener('change', function() {
        const details = document.getElementById('borrowed-details');
        if(this.checked) details.classList.remove('hidden');
        else details.classList.add('hidden');
    });
};

// --- TYPEWRITER ---
function runTypewriter() {
    const line1 = "BNWC INVENTORY SYSTEM";
    const line2 = "MONITORING EQUIPMENT & INSTRUMENTS";
    const container = document.getElementById('typewriter');
    let text = "";
    let fullText = line1 + "\n" + line2;
    let i = 0;
    function type() {
        
        if (i < fullText.length) {
            text += fullText.charAt(i);
            container.innerText = text;
            i++;
            setTimeout(type, Math.random() * 50 + 30);
        } else {
            setTimeout(() => {
                document.getElementById('intro-screen').style.opacity = '0';
                document.getElementById('intro-screen').style.transition = 'opacity 0.8s ease';
                setTimeout(() => {
                    document.getElementById('intro-screen').classList.add('hidden');
                    showScreen('home-screen');
                }, 800);
            }, 2000);
        }
    }
    type();
}

// --- NAVIGATION ---
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => {
        s.classList.add('hidden');
        s.classList.remove('fade-in');
    });
    const screen = document.getElementById(id);
    screen.classList.remove('hidden');
    screen.classList.add('fade-in');
}

function goToAdminLogin() {
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    showScreen('login-screen');
}

// --- LOGIN (CLIENT SIDE) ---
function handleLogin() {
    const u = document.getElementById('username').value;
    const p = document.getElementById('password').value;
    
    // HARDCODED CHECK (As requested)
    if(u === 'BNWC38' && p === 'JesusIsGod') {
        isAdmin = true;
        enterDashboard();
    } else {
        alert('Invalid Credentials');
    }
}

function enterAsGuest() {
    isAdmin = false;
    enterDashboard();
}

function logout() {
    isAdmin = false;
    showScreen('home-screen');
}

function enterDashboard() {
    showScreen('dashboard-screen');
    const fab = document.getElementById('add-btn');
    if(isAdmin) fab.classList.remove('hidden');
    else fab.classList.add('hidden');
    
    document.getElementById('search-input').value = "";
    searchText = "";
    fetchInventory();
}

// --- LIST LOGIC ---
function handleSearch() {
    searchText = document.getElementById('search-input').value.toLowerCase();
    renderList();
}

function handleSort() {
    sortOption = document.getElementById('sort-select').value;
    renderList();
}

async function fetchInventory() {
    const container = document.getElementById('inventory-container');
    container.innerHTML = '<div style="text-align:center; padding:20px;">Loading...</div>';

    try {
        const response = await fetch(API_URL);
        const data = await response.json();
        inventoryData = data;
        renderList();
    } catch (error) {
        container.innerHTML = '<div style="text-align:center; color:red;">Connection Error</div>';
        console.error("Fetch error:", error);
    }
}

function switchTab(cat) {
    currentCategory = cat;
    document.querySelectorAll('.tab-btn').forEach(btn => {
        if(btn.innerText === cat) btn.classList.add('active');
        else btn.classList.remove('active');
    });
    renderList();
}

function renderList() {
    const container = document.getElementById('inventory-container');
    container.innerHTML = '';

    let items = inventoryData.filter(i => i.category === currentCategory);
    if(searchText) items = items.filter(i => i.name.toLowerCase().includes(searchText));

    items.sort((a, b) => {
        if (sortOption === 'name') return a.name.localeCompare(b.name);
        else if (sortOption === 'condition') return conditionRank[b.cond] - conditionRank[a.cond];
        else if (sortOption === 'condition_rev') return conditionRank[a.cond] - conditionRank[b.cond];
    });

    if(items.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding-top:40px; color:#999; font-size:14px;">No items found</div>`;
        return;
    }

    items.forEach(item => {
        const ownerBadge = item.owner === 'Church' ? 'badge-church' : 'badge-person';
        const isBorrowed = (item.borrowed === true || item.borrowed === "true");
        
        // Show "Pastor John" instead of "Person" if available
        let displayOwner = item.owner;
        if(item.owner === 'Person' && item.ownerName) {
            displayOwner = item.ownerName; 
        }

        let borrowedHtml = '';
        if(isBorrowed) {
            borrowedHtml = `<div class="borrowed-alert"><span>⚠️ BORROWED BY: ${item.borrower.toUpperCase()}</span></div>`;
        }

        let actionHtml = '';
        if(isAdmin) {
            // Added Edit Button
            actionHtml = `
            <div class="action-row">
                <button class="edit-btn sound-btn" onclick="editItem(${item.id})">EDIT</button>
                <button class="delete-btn sound-btn" onclick="deleteItem(${item.id})">DELETE</button>
            </div>`;
        }

        const html = `
            <div class="item-card ${isBorrowed ? 'borrowed-state' : ''}">
                <div class="card-header">
                    <h3>${item.name}</h3>
                    <span class="badge ${ownerBadge}">${displayOwner}</span>
                </div>
                <div class="item-desc">${item.desc || 'No description provided.'}</div>
                
                <div class="card-meta">
                    <div class="meta-row">Qty: <strong>${item.qty}</strong></div>
                    <div class="meta-row">Cond: <strong>${item.cond}</strong></div>
                    <div class="meta-row" style="grid-column: span 2">Loc: <strong>${item.loc}</strong></div>
                </div>
                ${borrowedHtml}
                ${actionHtml}
            </div>
        `;
        container.innerHTML += html;
    });

    // Re-attach sounds
    document.querySelectorAll('.sound-btn').forEach(btn => btn.addEventListener('click', playClick));
}

// --- ADD / EDIT LOGIC ---

// Helper to show/hide "Whose Property" input
function toggleOwnerInput() {
    const ownerVal = document.getElementById('item-owner').value;
    const group = document.getElementById('owner-name-group');
    if(ownerVal === 'Person') group.classList.remove('hidden');
    else group.classList.add('hidden');
}

function openModal() {
    // Reset for "New Item" mode
    currentEditId = null; 
    document.getElementById('modal-title').innerText = "Add New Item";
    document.getElementById('save-btn-text').innerText = "SAVE ITEM";
    document.getElementById('add-modal').classList.remove('hidden');
    document.body.classList.add('no-scroll');
    
    // Clear inputs
    document.getElementById('item-name').value = '';
    document.getElementById('item-desc').value = '';
    document.getElementById('item-qty').value = '';
    document.getElementById('item-loc').value = '';
    document.getElementById('item-owner-name').value = '';
    document.getElementById('item-borrowed').checked = false;
    document.getElementById('item-borrower-name').value = '';
    document.getElementById('borrowed-details').classList.add('hidden');
    
    // Reset Owner dropdown
    document.getElementById('item-owner').value = 'Church';
    toggleOwnerInput();

    document.getElementById('add-modal').classList.remove('hidden');
}

// NEW: Function to fill modal with existing data
function editItem(id) {
    const item = inventoryData.find(i => i.id === id);
    if(!item) return;

    currentEditId = id; // Set ID so saveItem knows we are editing
    document.getElementById('modal-title').innerText = "Edit Item";
    document.getElementById('save-btn-text').innerText = "UPDATE ITEM";

    // Fill Inputs
    document.getElementById('item-name').value = item.name;
    document.getElementById('item-desc').value = item.desc;
    document.getElementById('item-qty').value = item.qty;
    document.getElementById('item-condition').value = item.cond;
    document.getElementById('item-loc').value = item.loc;
    
    document.getElementById('item-owner').value = item.owner;
    document.getElementById('item-owner-name').value = item.ownerName || '';
    toggleOwnerInput(); // Show/Hide input based on loaded data

    const isBorrowed = (item.borrowed === true || item.borrowed === "true");
    document.getElementById('item-borrowed').checked = isBorrowed;
    document.getElementById('item-borrower-name').value = item.borrower || '';
    
    const details = document.getElementById('borrowed-details');
    if(isBorrowed) details.classList.remove('hidden');
    else details.classList.add('hidden');

    document.getElementById('add-modal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('add-modal').classList.add('hidden');
    document.body.classList.remove('no-scroll');
}

async function saveItem() {
    const name = document.getElementById('item-name').value;
    const desc = document.getElementById('item-desc').value;
    const qty = document.getElementById('item-qty').value;
    const cond = document.getElementById('item-condition').value;
    const loc = document.getElementById('item-loc').value;
    const owner = document.getElementById('item-owner').value;
    const ownerName = document.getElementById('item-owner-name').value; // Capture new field
    const isBorrowed = document.getElementById('item-borrowed').checked;
    const borrowerName = isBorrowed ? document.getElementById('item-borrower-name').value : "";

    if(!name || !qty) {
        alert("Please provide Name and Quantity.");
        return;
    }
    
    // Determine ID (New ID if adding, Existing ID if editing)
    const idToUse = currentEditId ? currentEditId : Date.now();
    const actionType = currentEditId ? "edit" : "add";

    const itemData = {
        id: idToUse,
        name: name,
        desc: desc,
        category: currentCategory,
        qty: qty,
        cond: cond,
        loc: loc,
        owner: owner,
        ownerName: ownerName, // Send to sheet
        borrowed: isBorrowed,
        borrower: borrowerName
    };

    const saveBtn = document.getElementById('save-btn-text');
    saveBtn.innerText = "Processing...";

    try {
        await fetch(API_URL + "?action=" + actionType, {
            method: "POST",
            mode: "no-cors",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(itemData)
        });
        
        saveBtn.innerText = "SAVE ITEM";
        closeModal();
        fetchInventory(); 

    } catch (error) {
        alert("Failed to save.");
        saveBtn.innerText = "SAVE ITEM";
    }
}

function deleteItem(id) {
    if(confirm("Delete this item permanently?")) {
        sendToSheet({ id: id }, "delete");
        inventoryData = inventoryData.filter(i => i.id !== id);
        renderList();
    }
}

async function sendToSheet(itemData, action) {
    await fetch(API_URL + "?action=" + action, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(itemData)
    });
}