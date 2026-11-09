/**
 * ============================================
 * ⚡ TaskFlow - Advanced Animations
 * ============================================
 */

const API_URL = window.location.origin + '/api';
let workspace = null;
let currentMember = null;
let allTasks = [];
let allMembers = [];

// ============================================
// 🎯 Initialization with Skeleton
// ============================================
document.addEventListener('DOMContentLoaded', init);

async function init() {
    try {
        // Show skeleton loader
        showSkeleton();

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

        // Minimum skeleton display time for smooth transition
        await new Promise(resolve => setTimeout(resolve, 800));

        // Load data first
        await Promise.all([
            loadMembers(),
            loadTasks(),
            loadStats()
        ]);

        // Hide skeleton and show app FIRST
        hideSkeleton();

        // THEN display workspace and user info (after mainApp is visible)
        displayWorkspaceInfo();
        displayUserInfo();

        // Setup event listeners
        setupModalListeners();
        
        // Auto refresh every 30 seconds
        setInterval(() => {
            loadTasks();
            loadStats();
        }, 30000);

        // Show welcome toast
        showToast('success', 'مرحباً بعودتك!', `تم تحميل ${allTasks.length} مهمة`);

    } catch (error) {
        console.error('❌ Initialization error:', error);
        showToast('error', 'خطأ في التحميل', 'سيتم توجيهك لصفحة تسجيل الدخول');
        setTimeout(() => {
            window.location.href = '/login.html';
        }, 2000);
    }
}

// ============================================
// 🎬 Skeleton Loader Functions
// ============================================
function showSkeleton() {
    document.getElementById('skeletonLoader').style.display = 'block';
    document.getElementById('mainApp').style.display = 'none';
}

function hideSkeleton() {
    document.getElementById('skeletonLoader').style.display = 'none';
    document.getElementById('mainApp').style.display = 'block';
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
    const workspaceNameEl = document.getElementById('workspaceName');
    const workspaceCodeEl = document.getElementById('workspaceCode');
    const codeTextEl = document.getElementById('codeText');

    if (workspaceNameEl) workspaceNameEl.textContent = workspace.name;
    if (workspaceCodeEl) workspaceCodeEl.textContent = workspace.code;
    if (codeTextEl) codeTextEl.textContent = workspace.code;
}

function displayUserInfo() {
    const userAvatarEl = document.getElementById('userAvatar');
    const userNameEl = document.getElementById('userName');
    
    if (!userAvatarEl || !userNameEl) return;

    const initial = currentMember.name.charAt(0).toUpperCase();
    const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    userAvatarEl.textContent = initial;
    userAvatarEl.style.background = color;
    userNameEl.textContent = currentMember.name;
}

function displayMembers() {
    const container = document.getElementById('membersList');
    const countEl = document.getElementById('membersCount');
    
    if (!allMembers || allMembers.length === 0) {
        container.innerHTML = '<div style="text-align: center; color: var(--text-disabled); font-size: 13px; padding: 20px;">لا يوجد أعضاء</div>';
        countEl.textContent = '0';
        return;
    }

    countEl.textContent = allMembers.length;

    container.innerHTML = allMembers.map(member => {
        const initial = (member.name || 'U').charAt(0).toUpperCase();
        const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        return `
            <div class="member-item">
                <div class="member-avatar-small" style="background: ${color}">
                    ${initial}
                </div>
                <div class="member-info">
                    <div class="member-name">${escapeHtml(member.name || 'مستخدم')}</div>
                    <div class="member-role ${member.role === 'owner' ? 'owner' : ''}">${member.role === 'owner' ? '👑 مالك' : 'عضو'}</div>
                </div>
            </div>
        `;
    }).join('');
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
            <div class="kanban-column" data-status="${column.status}">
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
        <div class="task-card priority-${task.priority}" 
             data-task-id="${task.id}"
             draggable="true"
             onclick="openTaskDetails(${task.id})">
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
            displayMembers();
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
            showToast('success', 'نجحت العملية!', 'تم إضافة المهمة بنجاح');
            closeNewTaskModal();
            await loadTasks();
            await loadStats();
        } else {
            showToast('error', 'فشلت العملية', result.error || 'فشل إضافة المهمة');
        }
    } catch (error) {
        console.error('❌ Error creating task:', error);
        showToast('error', 'خطأ في الإضافة', 'تعذر الاتصال بالخادم');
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
            showToast('success', 'تم التحديث!', 'تغيرت حالة المهمة بنجاح');
            closeTaskDetailsModal();
            await loadTasks();
            await loadStats();
        } else {
            showToast('error', 'فشل التحديث', result.error || 'تعذر تحديث المهمة');
        }
    } catch (error) {
        console.error('❌ Error updating task:', error);
        showToast('error', 'خطأ في التحديث', 'تعذر الاتصال بالخادم');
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
    const codeEl = document.getElementById('workspaceCode');
    const codeText = document.getElementById('codeText');
    
    navigator.clipboard.writeText(code).then(() => {
        // Change to checkmark
        codeEl.classList.add('copied');
        codeText.textContent = '✓ تم النسخ';
        
        // Show success toast
        showToast('success', 'تم النسخ!', `كود المساحة: ${code}`);
        
        // Reset after 2 seconds
        setTimeout(() => {
            codeEl.classList.remove('copied');
            codeText.textContent = code;
        }, 2000);
    }).catch(() => {
        // Fallback: show prompt
        prompt('كود المساحة:', code);
        showToast('info', 'كود المساحة', code);
    });
}

function logout() {
    if (confirm('هل تريد تسجيل الخروج؟')) {
        localStorage.clear();
        showToast('success', 'تم تسجيل الخروج', 'نراك قريباً!');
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

// ============================================
// 🔔 Advanced Toast Notification System
// ============================================
let toastId = 0;

function showToast(type, title, message) {
    const container = document.getElementById('toastContainer');
    const id = toastId++;
    
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.id = `toast-${id}`;
    toast.innerHTML = `
        <div class="toast-icon">${icons[type]}</div>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="removeToast(${id})">×</button>
    `;
    
    container.appendChild(toast);
    
    // Auto remove after 4 seconds
    setTimeout(() => removeToast(id), 4000);
}

function removeToast(id) {
    const toast = document.getElementById(`toast-${id}`);
    if (toast) {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }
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

// ============================================
// 🎯 DRAG & DROP SYSTEM
// ============================================

let draggedTaskId = null;
let draggedElement = null;

function handleDragStart(event, taskId) {
    draggedTaskId = taskId;
    draggedElement = event.target;
    
    // Add dragging class
    event.target.classList.add('dragging');
    
    // Set drag data
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/html', event.target.innerHTML);
    
    // Add visual feedback
    event.target.style.opacity = '0.5';
}

function handleDragEnd(event) {
    // Remove dragging class
    event.target.classList.remove('dragging');
    event.target.style.opacity = '1';
    
    // Remove drag-over from all columns
    document.querySelectorAll('.kanban-column').forEach(col => {
        col.classList.remove('drag-over');
    });
    
    draggedTaskId = null;
    draggedElement = null;
}

function setupDragAndDrop() {
    const columns = document.querySelectorAll('.kanban-column');
    
    columns.forEach(column => {
        // Allow drop
        column.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            column.classList.add('drag-over');
        });
        
        // Remove highlight
        column.addEventListener('dragleave', (e) => {
            if (e.target === column) {
                column.classList.remove('drag-over');
            }
        });
        
        // Handle drop
        column.addEventListener('drop', async (e) => {
            e.preventDefault();
            column.classList.remove('drag-over');
            
            if (draggedTaskId) {
                const newStatus = column.getAttribute('data-status');
                const task = allTasks.find(t => t.id === draggedTaskId);
                
                if (task && task.status !== newStatus) {
                    // Update task status
                    await updateTaskStatusDrag(draggedTaskId, newStatus);
                }
            }
        });
    });
    
    // Setup task cards drag events
    const taskCards = document.querySelectorAll('.task-card');
    taskCards.forEach(card => {
        card.addEventListener('dragstart', (e) => {
            const taskId = parseInt(card.getAttribute('data-task-id'));
            handleDragStart(e, taskId);
        });
        
        card.addEventListener('dragend', handleDragEnd);
    });
}

async function updateTaskStatusDrag(taskId, newStatus) {
    try {
        const response = await authFetch(`${API_URL}/workspaces/${workspace.id}/tasks/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
        });

        if (!response) return;

        const result = await response.json();
        if (result.success) {
            showToast('success', 'تم النقل!', 'تغيرت حالة المهمة بنجاح');
            await loadTasks();
            await loadStats();
        } else {
            showToast('error', 'فشل النقل', result.error || 'تعذر تحديث المهمة');
            await loadTasks(); // Reload to reset
        }
    } catch (error) {
        console.error('❌ Error updating task:', error);
        showToast('error', 'خطأ في النقل', 'تعذر الاتصال بالخادم');
        await loadTasks(); // Reload to reset
    }
}

// Update displayKanbanBoard to setup drag & drop
const originalDisplayKanbanBoard = displayKanbanBoard;
window.displayKanbanBoard = function() {
    originalDisplayKanbanBoard.call(this);
    // Setup drag & drop after rendering
    setTimeout(() => setupDragAndDrop(), 100);
};

console.log('✨ TaskFlow with Drag & Drop initialized');
