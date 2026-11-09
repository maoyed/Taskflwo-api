/**
 * 🚀 نظام إدارة المهام - Frontend Logic
 */

const API_URL = window.location.origin + '/api';
let workspace = null;
let currentMember = null;
let allTasks = [];
let allMembers = [];
let currentFilter = 'all';

// ============= Helper Functions =============

/**
 * دالة مساعدة لإرسال الطلبات مع Token
 */
function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
    };
}

/**
 * Fetch مع المصادقة
 */
async function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    
    console.log('📡 authFetch:', url);
    console.log('🔑 Token:', token ? token.substring(0, 20) + '...' : 'مفقود');
    
    const headers = {
        ...getAuthHeaders(),
        ...(options.headers || {})
    };
    
    try {
        const response = await fetch(url, {
            ...options,
            headers
        });
        
        console.log('📥 Response:', response.status, response.statusText);
        
        // إذا 401، ارجع لصفحة Login
        if (response.status === 401) {
            console.error('❌ 401 Unauthorized - Token منتهي أو غير صحيح');
            alert('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجدداً');
            localStorage.clear();
            window.location.href = '/login.html';
            return null;
        }
        
        return response;
    } catch (error) {
        console.error('❌ خطأ في الاتصال:', error);
        throw error;
    }
}

// ============= Initialize =============

document.addEventListener('DOMContentLoaded', init);

async function init() {
    try {
        // جلب معلومات المساحة من localStorage
        const workspaceData = JSON.parse(localStorage.getItem('workspace'));
        const memberData = JSON.parse(localStorage.getItem('member'));
        const token = localStorage.getItem('token');

        console.log('Workspace:', workspaceData);
        console.log('Member:', memberData);
        console.log('Token:', token ? 'موجود' : 'مفقود');

        if (!workspaceData || !memberData || !token) {
            console.error('بيانات المساحة أو العضو أو Token مفقودة');
            alert('لم يتم العثور على بيانات تسجيل الدخول. سيتم توجيهك لصفحة تسجيل الدخول.');
            window.location.href = '/login.html';
            return;
        }

        workspace = workspaceData;
        currentMember = memberData;

        // عرض معلومات المستخدم والمساحة
        displayWorkspaceInfo();
        displayUserInfo();

        // جلب البيانات
        await Promise.all([
            loadMembers(),
            loadTasks(),
            loadStats()
        ]);

        // إعداد المستمعين
        setupEventListeners();
        
        console.log('✅ تم تحميل الصفحة بنجاح');
    } catch (error) {
        console.error('❌ خطأ في تهيئة الصفحة:', error);
        alert('حدث خطأ في تحميل الصفحة: ' + error.message);
    }
}

// ============= Display Functions =============

function displayWorkspaceInfo() {
    document.getElementById('workspaceName').textContent = workspace.name;
    document.getElementById('workspaceCode').textContent = `الكود: ${workspace.code}`;
}

function displayUserInfo() {
    const avatar = document.getElementById('userAvatar');
    avatar.style.backgroundColor = currentMember.avatar_color;
    avatar.textContent = currentMember.name.charAt(0);

    document.getElementById('userName').textContent = currentMember.name;
    document.getElementById('userRole').textContent = 
        currentMember.role === 'owner' ? 'مالك المساحة' : 'عضو';
}

// ============= Load Data =============

async function loadMembers() {
    try {
        const response = await authFetch(`${API_URL}/workspaces/${workspace.id}/members`);
        if (!response) return;
        const result = await response.json();

        if (result.success) {
            allMembers = result.data;
            displayMembers();
            populateAssignSelect();
        }
    } catch (error) {
        console.error('خطأ في جلب الأعضاء:', error);
    }
}

async function loadTasks() {
    try {
        // إضافة loading state
        const kanbanBoard = document.getElementById('kanbanBoard');
        kanbanBoard.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 60px;">
                <div class="loading" style="width: 50px; height: 50px; border-width: 5px;"></div>
                <p style="margin-top: 20px; color: #6b7280; font-size: 1.1rem;">جاري تحميل المهام...</p>
            </div>
        `;
        
        let url = `${API_URL}/workspaces/${workspace.id}/tasks`;
        
        if (currentFilter && currentFilter !== 'all') {
            url += `?status=${currentFilter}`;
        }

        const response = await authFetch(url);
        if (!response) return;
        const result = await response.json();

        if (result.success) {
            allTasks = result.data;
            displayKanbanBoard();
        }
    } catch (error) {
        console.error('خطأ في جلب المهام:', error);
        showToast('خطأ في تحميل المهام', 'error');
    }
}

async function loadStats() {
    try {
        const response = await authFetch(`${API_URL}/workspaces/${workspace.id}/stats`);
        if (!response) return;
        const result = await response.json();

        if (result.success) {
            document.getElementById('statTodo').textContent = result.data.todo || 0;
            document.getElementById('statInProgress').textContent = result.data.in_progress || 0;
            document.getElementById('statInReview').textContent = result.data.in_review || 0;
            document.getElementById('statDone').textContent = result.data.done || 0;
        }
    } catch (error) {
        console.error('خطأ في جلب الإحصائيات:', error);
    }
}

// ============= Display Functions =============

function displayMembers() {
    const container = document.getElementById('membersList');
    
    console.log('📋 عرض الأعضاء:', allMembers);
    
    if (!allMembers || allMembers.length === 0) {
        container.innerHTML = '<div class="empty-state">لا يوجد أعضاء</div>';
        return;
    }

    container.innerHTML = allMembers.map(member => {
        console.log('👤 عضو:', member);
        return `
            <div class="member-item">
                <div class="member-avatar" style="background-color: ${member.avatar_color || '#667eea'}">
                    ${(member.name || 'U').charAt(0).toUpperCase()}
                </div>
                <div>
                    <div style="font-weight: bold; font-size: 0.9rem;">${member.name || 'بدون اسم'}</div>
                    <div style="font-size: 0.75rem; color: #999;">
                        ${member.role === 'owner' ? 'مالك' : 'عضو'}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function populateAssignSelect() {
    const select = document.getElementById('taskAssignedTo');
    
    const options = allMembers.map(member => 
        `<option value="${member.id}">${member.name}</option>`
    ).join('');
    
    select.innerHTML = '<option value="">لم يتم التعيين</option>' + options;
}

function displayKanbanBoard() {
    const container = document.getElementById('kanbanBoard');
    
    const columns = [
        { id: 'todo', title: '⏳ قيد الانتظار', status: 'todo' },
        { id: 'in_progress', title: '🔄 جاري العمل', status: 'in_progress' },
        { id: 'in_review', title: '👀 قيد المراجعة', status: 'in_review' },
        { id: 'done', title: '✅ مكتمل', status: 'done' }
    ];

    container.innerHTML = columns.map(column => {
        const tasks = allTasks.filter(task => task.status === column.status);
        
        return `
            <div class="kanban-column" data-status="${column.status}">
                <div class="column-header">
                    <span class="column-title">${column.title}</span>
                    <span class="column-count">${tasks.length}</span>
                </div>
                ${tasks.length === 0 ? 
                    '<div class="empty-state">لا توجد مهام</div>' :
                    tasks.map(task => renderTaskCard(task)).join('')
                }
            </div>
        `;
    }).join('');
}

function renderTaskCard(task) {
    const priorityClass = `priority-${task.priority}`;
    const priorityText = {
        'low': 'منخفضة',
        'medium': 'متوسطة',
        'high': 'عالية'
    }[task.priority];

    return `
        <div class="task-card" onclick="openTaskDetails(${task.id})" 
             draggable="true" 
             ondragstart="handleDragStart(event, ${task.id})"
             ondragend="handleDragEnd(event)">
            <div class="task-title">${task.title}</div>
            ${task.description ? 
                `<div class="task-description">${task.description}</div>` : 
                ''
            }
            <div class="task-meta">
                <div class="task-assigned">
                    ${task.assigned_to ? `
                        <div class="task-assigned-avatar" style="background-color: ${task.assigned_to_color}">
                            ${task.assigned_to_name.charAt(0)}
                        </div>
                        <span>${task.assigned_to_name}</span>
                    ` : '<span>غير مسند</span>'}
                </div>
                <div class="priority-badge ${priorityClass}">
                    ${priorityText}
                </div>
            </div>
        </div>
    `;
}

// ============= Task Operations =============

async function addTask(taskData) {
    try {
        const response = await authFetch(`${API_URL}/workspaces/${workspace.id}/tasks`, {
            method: 'POST',
            body: JSON.stringify({
                ...taskData,
                created_by: currentMember.id
            })
        });
        if (!response) return;

        const result = await response.json();

        if (result.success) {
            showToast('تم إضافة المهمة بنجاح', 'success');
            closeAddTaskModal();
            await loadTasks();
            await loadStats();
        } else {
            showToast(result.error, 'error');
        }
    } catch (error) {
        console.error('خطأ في إضافة المهمة:', error);
        showToast('حدث خطأ في إضافة المهمة', 'error');
    }
}

async function updateTaskStatus(taskId, newStatus) {
    try {
        const response = await authFetch(`${API_URL}/workspaces/${workspace.id}/tasks/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
        });
        if (!response) return;

        const result = await response.json();

        if (result.success) {
            showToast('تم تحديث حالة المهمة', 'success');
            await loadTasks();
            await loadStats();
        }
    } catch (error) {
        console.error('خطأ في تحديث المهمة:', error);
    }
}

let currentTaskId = null;

function openTaskDetails(taskId) {
    const task = allTasks.find(t => t.id === taskId);
    if (!task) return;

    currentTaskId = taskId;

    // ملء البيانات
    document.getElementById('taskDetailsTitle').textContent = task.title;
    document.getElementById('taskDetailsDescription').textContent = task.description || 'لا يوجد وصف';
    document.getElementById('taskDetailsStatus').value = task.status;
    
    // الأولوية
    const priorityText = {
        'low': 'منخفضة 🟢',
        'medium': 'متوسطة 🟡',
        'high': 'عالية 🔴'
    }[task.priority];
    const priorityClass = `priority-${task.priority}`;
    document.getElementById('taskDetailsPriority').innerHTML = 
        `<span class="priority-badge ${priorityClass}">${priorityText}</span>`;
    
    // المسندة إلى
    const assignedText = task.assigned_to ? 
        `<div style="display: flex; align-items: center; gap: 10px;">
            <div class="task-assigned-avatar" style="background-color: ${task.assigned_to_color}">
                ${task.assigned_to_name.charAt(0)}
            </div>
            <span>${task.assigned_to_name}</span>
        </div>` : 
        'غير مسندة';
    document.getElementById('taskDetailsAssigned').innerHTML = assignedText;

    // فتح Modal
    document.getElementById('taskDetailsModal').classList.add('active');
}

function closeTaskDetailsModal() {
    document.getElementById('taskDetailsModal').classList.remove('active');
    currentTaskId = null;
}

async function updateTaskStatusFromModal() {
    if (!currentTaskId) return;
    
    const newStatus = document.getElementById('taskDetailsStatus').value;
    await updateTaskStatus(currentTaskId, newStatus);
    
    // إغلاق Modal
    closeTaskDetailsModal();
}

// ============= Modal Functions =============

function openAddTaskModal() {
    document.getElementById('addTaskModal').classList.add('active');
}

function closeAddTaskModal() {
    document.getElementById('addTaskModal').classList.remove('active');
    document.getElementById('addTaskForm').reset();
}

// ============= Event Listeners =============

function setupEventListeners() {
    // Add Task Form
    document.getElementById('addTaskForm').addEventListener('submit', (e) => {
        e.preventDefault();

        const taskData = {
            title: document.getElementById('taskTitle').value,
            description: document.getElementById('taskDescription').value,
            assigned_to: document.getElementById('taskAssignedTo').value || null,
            priority: document.getElementById('taskPriority').value
        };

        addTask(taskData);
    });

    // Filter Buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            loadTasks();
        });
    });

    // Close modal on outside click
    document.getElementById('addTaskModal').addEventListener('click', (e) => {
        if (e.target.id === 'addTaskModal') {
            closeAddTaskModal();
        }
    });

    // Close task details modal on outside click
    document.getElementById('taskDetailsModal').addEventListener('click', (e) => {
        if (e.target.id === 'taskDetailsModal') {
            closeTaskDetailsModal();
        }
    });
}

// ============= Utilities =============

function logout() {
    // تأكيد الخروج
    if (confirm('هل تريد تسجيل الخروج؟')) {
        // مسح جميع البيانات من localStorage
        localStorage.removeItem('token');
        localStorage.removeItem('workspace');
        localStorage.removeItem('member');
        
        // عرض رسالة
        showToast('تم تسجيل الخروج بنجاح', 'success');
        
        // الانتقال لصفحة Login بعد ثانية
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 1000);
    }
}

function showToast(message, type = 'success') {
    // إزالة أي toast قديم
    const oldToast = document.querySelector('.toast');
    if (oldToast) oldToast.remove();

    // إنشاء toast جديد
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    // أيقونة حسب النوع
    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    
    toast.innerHTML = `
        <span style="font-size: 1.5rem;">${icon}</span>
        <span style="font-weight: 500;">${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    // إظهار Toast
    setTimeout(() => toast.classList.add('show'), 10);
    
    // إخفاء وإزالة Toast
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

// Smooth scrolling للنظام
document.documentElement.style.scrollBehavior = 'smooth';

// Auto refresh every 30 seconds
setInterval(() => {
    loadTasks();
    loadStats();
}, 30000);

// ============= Drag & Drop Functions =============

let draggedTaskId = null;

function handleDragStart(event, taskId) {
    draggedTaskId = taskId;
    event.target.classList.add('dragging');
    event.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(event) {
    event.target.classList.remove('dragging');
    
    // إزالة drag-over من جميع الأعمدة
    document.querySelectorAll('.kanban-column').forEach(col => {
        col.classList.remove('drag-over');
    });
}

// إضافة event listeners للأعمدة
function setupDragAndDrop() {
    const columns = document.querySelectorAll('.kanban-column');
    
    columns.forEach(column => {
        column.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            column.classList.add('drag-over');
        });
        
        column.addEventListener('dragleave', (e) => {
            if (e.target === column) {
                column.classList.remove('drag-over');
            }
        });
        
        column.addEventListener('drop', async (e) => {
            e.preventDefault();
            column.classList.remove('drag-over');
            
            if (draggedTaskId) {
                const newStatus = column.getAttribute('data-status');
                await updateTaskStatus(draggedTaskId, newStatus);
                draggedTaskId = null;
            }
        });
    });
}

// تحديث displayKanbanBoard لتضمين drag & drop
const originalDisplayKanbanBoard = displayKanbanBoard;
displayKanbanBoard = function() {
    originalDisplayKanbanBoard.apply(this, arguments);
    // إعداد drag & drop بعد رسم الـ board
    setTimeout(setupDragAndDrop, 100);
};
