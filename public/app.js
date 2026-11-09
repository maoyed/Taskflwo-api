/**
 * ============================================
 * 🚀 TaskFlow - Modern Task Management
 * ============================================
 */

const API_URL = window.location.origin + '/api';
let workspace = null;
let currentMember = null;
let allTasks = [];
let allMembers = [];

// ============================================
// 🎯 Initialization
// ============================================
document.addEventListener('DOMContentLoaded', init);

async function init() {
    try {
        // Get data from localStorage
        const workspaceData = JSON.parse(localStorage.getItem('workspace'));
        const memberData = JSON.parse(localStorage.getItem('member'));
        const token = localStorage.getItem('token');

        if (!workspaceData || !memberData || !token) {
            console.error('❌ Missing authentication data');
            window.location.href = '/login.html';
            return;
        }

        workspace = workspaceData;
        currentMember = memberData;

        // Display workspace and user info
        displayWorkspaceInfo();
        displayUserInfo();

        // Load data
        await Promise.all([
            loadMembers(),
            loadTasks(),
            loadStats()
        ]);

        // Hide loading overlay
        document.getElementById('loadingOverlay').classList.add('hide');

        // Setup event listeners
        setupModalListeners();
        
        // Auto refresh every 30 seconds
        setInterval(() => {
            loadTasks();
            loadStats();
        }, 30000);

    } catch (error) {
        console.error('❌ Initialization error:', error);
        alert('حدث خطأ في تحميل البيانات. سيتم توجيهك لصفحة تسجيل الدخول.');
        window.location.href = '/login.html';
    }
}

// ============================================
// 🔐 Auth Helper
// ============================================
function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
    };
}

async function authFetch(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            ...getAuthHeaders(),
            ...(options.headers || {})
        }
    });

    if (response.status === 401) {
        console.error('❌ 401 Unauthorized');
        alert('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجدداً');
        localStorage.clear();
        window.location.href = '/login.html';
        return null;
    }

    return response;
}

// ============================================
// 📊 Display Functions
// ============================================
function displayWorkspaceInfo() {
    document.getElementById('workspaceName').textContent = workspace.name;
    document.getElementById('workspaceCode').textContent = workspace.code;
}

function displayUserInfo() {
    const initial = currentMember.name.charAt(0).toUpperCase();
    const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    document.getElementById('userAvatar').textContent = initial;
    document.getElementById('userAvatar').style.background = color;
    document.getElementById('userName').textContent = currentMember.name;
}

function displayKanbanBoard() {
    const container = document.getElementById('kanbanBoard');
    
    const columns = [
        { id: 'todo', title: '⏳ قيد الانتظار', status: 'todo', icon: 'todo' },
        { id: 'in_progress', title: '🔄 جاري العمل', status: 'in_progress', icon: 'progress' },
        { id: 'in_review', title: '👀 قيد المراجعة', status: 'in_review', icon: 'review' },
        { id: 'done', title: '✅ مكتمل', status: 'done', icon: 'done' }
    ];

    container.innerHTML = columns.map(column => {
        const tasks = allTasks.filter(task => task.status === column.status);
        
        return `
            <div class="kanban-column">
                <div class="column-header">
                    <div class="column-title">
                        <div class="column-icon ${column.icon}">${column.title.split(' ')[0]}</div>
                        <span>${column.title.split(' ').slice(1).join(' ')}</span>
                    </div>
                    <div class="column-count">${tasks.length}</div>
                </div>
                <div class="column-tasks">
                    ${tasks.length === 0 ? 
                        '<div class="empty-state">لا توجد مهام</div>' :
                        tasks.map(task => renderTaskCard(task)).join('')
                    }
                </div>
            </div>
        `;
    }).join('');
}

function renderTaskCard(task) {
    const priorityText = {
        'low': 'منخفضة',
        'medium': 'متوسطة',
        'high': 'عالية'
    }[task.priority];

    return `
        <div class="task-card priority-${task.priority}" onclick="openTaskDetails(${task.id})" draggable="true">
            <div class="task-title">${escapeHtml(task.title)}</div>
            ${task.description ? 
                `<div class="task-description">${escapeHtml(task.description)}</div>` : 
                ''
            }
            <div class="task-footer">
                <div class="task-assignee">
                    ${task.assigned_to ? `
                        <div class="assignee-avatar" style="background: ${task.assigned_to_color}">
                            ${task.assigned_to_name.charAt(0).toUpperCase()}
                        </div>
                        <span class="assignee-name">${escapeHtml(task.assigned_to_name)}</span>
                    ` : '<span class="assignee-name" style="color: var(--text-disabled)">غير مسندة</span>'}
                </div>
                <div class="task-priority ${task.priority}">${priorityText}</div>
            </div>
        </div>
    `;
}

// ============================================
// 📡 Data Loading
// ============================================
async function loadMembers() {
    try {
        const response = await authFetch(`${API_URL}/workspaces/${workspace.id}/members`);
        if (!response) return;
        
        const result = await response.json();
        if (result.success) {
            allMembers = result.data;
            populateAssignSelect();
        }
    } catch (error) {
        console.error('❌ Error loading members:', error);
    }
}

async function loadTasks() {
    try {
        const response = await authFetch(`${API_URL}/workspaces/${workspace.id}/tasks`);
        if (!response) return;
        
        const result = await response.json();
        if (result.success) {
            allTasks = result.data;
            displayKanbanBoard();
        }
    } catch (error) {
        console.error('❌ Error loading tasks:', error);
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
        console.error('❌ Error loading stats:', error);
    }
}

// ============================================
// 📝 New Task Modal
// ============================================
function openNewTaskModal() {
    document.getElementById('newTaskModal').classList.add('active');
}

function closeNewTaskModal() {
    document.getElementById('newTaskModal').classList.remove('active');
    document.getElementById('newTaskForm').reset();
}

async function submitNewTask() {
    const title = document.getElementById('taskTitle').value;
    const description = document.getElementById('taskDescription').value;
    const assignedTo = document.getElementById('taskAssignedTo').value || null;
    const priority = document.getElementById('taskPriority').value;

    if (!title.trim()) {
        alert('⚠️ يرجى إدخال عنوان المهمة');
        return;
    }

    try {
        const response = await authFetch(`${API_URL}/workspaces/${workspace.id}/tasks`, {
            method: 'POST',
            body: JSON.stringify({
                title,
                description,
                assigned_to: assignedTo,
                priority,
                created_by: currentMember.id
            })
        });

        if (!response) return;

        const result = await response.json();
        if (result.success) {
            showToast('✅ تم إضافة المهمة بنجاح', 'success');
            closeNewTaskModal();
            await loadTasks();
            await loadStats();
        } else {
            alert('❌ ' + (result.error || 'فشل إضافة المهمة'));
        }
    } catch (error) {
        console.error('❌ Error creating task:', error);
        alert('❌ خطأ في إضافة المهمة');
    }
}

// ============================================
// 📋 Task Details Modal
// ============================================
function openTaskDetails(taskId) {
    const task = allTasks.find(t => t.id === taskId);
    if (!task) return;

    const priorityText = {
        'low': '🟢 منخفضة',
        'medium': '🟡 متوسطة',
        'high': '🔴 عالية'
    }[task.priority];

    const statusOptions = [
        { value: 'todo', label: '⏳ قيد الانتظار' },
        { value: 'in_progress', label: '🔄 جاري العمل' },
        { value: 'in_review', label: '👀 قيد المراجعة' },
        { value: 'done', label: '✅ مكتمل' }
    ];

    document.getElementById('taskDetailsTitle').textContent = task.title;
    document.getElementById('taskDetailsBody').innerHTML = `
        <div class="form-group">
            <label>الوصف</label>
            <p style="padding: 12px; background: var(--bg-primary); border-radius: var(--radius-md); margin: 0; color: var(--text-secondary);">
                ${task.description || 'لا يوجد وصف'}
            </p>
        </div>
        <div class="form-group">
            <label>الحالة</label>
            <select id="taskStatus" class="form-control" onchange="updateTaskStatus(${task.id}, this.value)">
                ${statusOptions.map(opt => 
                    `<option value="${opt.value}" ${task.status === opt.value ? 'selected' : ''}>${opt.label}</option>`
                ).join('')}
            </select>
        </div>
        <div class="form-group">
            <label>مسندة إلى</label>
            <p style="padding: 12px; background: var(--bg-primary); border-radius: var(--radius-md); margin: 0; color: var(--text-secondary);">
                ${task.assigned_to ? 
                    `<span style="display: flex; align-items: center; gap: 8px;">
                        <div class="assignee-avatar" style="background: ${task.assigned_to_color}">
                            ${task.assigned_to_name.charAt(0).toUpperCase()}
                        </div>
                        ${escapeHtml(task.assigned_to_name)}
                    </span>` : 
                    'غير مسندة'
                }
            </p>
        </div>
        <div class="form-group">
            <label>الأولوية</label>
            <p style="padding: 12px; background: var(--bg-primary); border-radius: var(--radius-md); margin: 0;">
                <span class="task-priority ${task.priority}">${priorityText}</span>
            </p>
        </div>
    `;

    document.getElementById('taskDetailsModal').classList.add('active');
}

function closeTaskDetailsModal() {
    document.getElementById('taskDetailsModal').classList.remove('active');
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
            showToast('✅ تم تحديث حالة المهمة', 'success');
            closeTaskDetailsModal();
            await loadTasks();
            await loadStats();
        } else {
            alert('❌ ' + (result.error || 'فشل تحديث المهمة'));
        }
    } catch (error) {
        console.error('❌ Error updating task:', error);
        alert('❌ خطأ في تحديث المهمة');
    }
}

// ============================================
// 🔧 Utility Functions
// ============================================
function populateAssignSelect() {
    const select = document.getElementById('taskAssignedTo');
    const options = allMembers.map(member => 
        `<option value="${member.id}">${escapeHtml(member.name)}</option>`
    ).join('');
    select.innerHTML = '<option value="">لم يتم التعيين</option>' + options;
}

function copyWorkspaceCode() {
    const code = workspace.code;
    navigator.clipboard.writeText(code).then(() => {
        showToast('✅ تم نسخ الكود: ' + code, 'success');
    }).catch(() => {
        prompt('كود المساحة:', code);
    });
}

function logout() {
    if (confirm('هل تريد تسجيل الخروج؟')) {
        localStorage.clear();
        showToast('✅ تم تسجيل الخروج بنجاح', 'success');
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 1000);
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showToast(message, type = 'success') {
    // Create toast element
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(50%);
        background: var(--surface-elevated);
        border: 1px solid var(--border-color);
        color: var(--text-primary);
        padding: 16px 24px;
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-xl);
        z-index: 10000;
        font-size: 14px;
        font-weight: 500;
        animation: slideUp 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================
// 🎪 Modal Event Listeners
// ============================================
function setupModalListeners() {
    // Close modals when clicking outside
    document.getElementById('newTaskModal').addEventListener('click', (e) => {
        if (e.target.id === 'newTaskModal') {
            closeNewTaskModal();
        }
    });

    document.getElementById('taskDetailsModal').addEventListener('click', (e) => {
        if (e.target.id === 'taskDetailsModal') {
            closeTaskDetailsModal();
        }
    });

    // Submit form on Enter
    document.getElementById('newTaskForm').addEventListener('submit', (e) => {
        e.preventDefault();
        submitNewTask();
    });
}

console.log('✅ TaskFlow initialized successfully');
