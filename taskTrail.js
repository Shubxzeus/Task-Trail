// Enhanced Task Trail with advanced features
const TASKS_KEY = 'tasktrail.tasks.v2'
let tasks = JSON.parse(localStorage.getItem(TASKS_KEY) || '[]')
let sortNewest = true
let currentFilter = 'all'
let currentView = 'list'
let currentEditingTask = null
let timerInterval = null
let timerSeconds = 25 * 60
let isTimerRunning = false

// DOM Elements
const qs = s => document.querySelector(s)
const qsa = s => document.querySelectorAll(s)

// Stats elements
const totalEl = qs('#total')
const compEl = qs('#completed')
const pendEl = qs('#pending')
const rateEl = qs('#rate')
const totalSubEl = qs('#totalSub')
const completedSubEl = qs('#completedSub')
const pendingSubEl = qs('#pendingSub')
const streakEl = qs('#streak')

// List and views
const listEl = qs('#taskList')
const emptyEl = qs('#emptyState')
const kanbanView = qs('#kanbanView')
const kanbanTodo = qs('#kanbanTodo')
const kanbanProgress = qs('#kanbanProgress')
const kanbanCompleted = qs('#kanbanCompleted')
const calendarView = qs('#calendarView')
const calendarGrid = qs('#calendarGrid')
const currentMonthEl = qs('#currentMonth')

// Form elements
const addBtn = qs('#addBtn')
const newTaskBtn = qs('#newTaskBtn')
const addInput = qs('#taskInput')
const prioritySelect = qs('#prioritySelect')
const categorySelect = qs('#categorySelect')
const dueInput = qs('#dueInput')
const timeEstimate = qs('#timeEstimate')
const searchInput = qs('#search')
const clearBtn = qs('#clearBtn')
const sortBtn = qs('#sortBtn')

// Modal elements
const taskModal = qs('#taskModal')
const modalTitle = qs('#modalTitle')
const modalTaskTitle = qs('#modalTaskTitle')
const modalTaskDescription = qs('#modalTaskDescription')
const modalTaskPriority = qs('#modalTaskPriority')
const modalTaskCategory = qs('#modalTaskCategory')
const modalTaskDue = qs('#modalTaskDue')
const modalTaskTime = qs('#modalTaskTime')
const modalSubtasks = qs('#modalSubtasks')
const modalTaskRecurrence = qs('#modalTaskRecurrence')
const addSubtaskBtn = qs('#addSubtask')
const saveModalBtn = qs('#saveModal')
const cancelModalBtn = qs('#cancelModal')
const closeModalBtn = qs('#closeModal')

// Focus mode elements
const focusMode = qs('#focusMode')
const focusModeBtn = qs('#focusModeBtn')
const focusTaskTitle = qs('#focusTaskTitle')
const focusTaskDescription = qs('#focusTaskDescription')
const timerEl = qs('#timer')
const startTimerBtn = qs('#startTimer')
const pauseTimerBtn = qs('#pauseTimer')
const resetTimerBtn = qs('#resetTimer')
const exitFocusBtn = qs('#exitFocus')
const timerMinutesInput = qs('#timerMinutes')
const applyTimerBtn = qs('#applyTimer')

// Toast notification
const toast = qs('#toast')
const toastMessage = qs('#toastMessage')

// Theme toggle
const themeToggle = qs('#themeToggle')

// Utility functions
function save() {
    localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
}

function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function formatDate(date) {
    if (!date) return ''
    const d = new Date(date)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function isOverdue(dueDate) {
    if (!dueDate) return false
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const due = new Date(dueDate)
    due.setHours(0, 0, 0, 0)
    return due < today
}

function isDueToday(dueDate) {
    if (!dueDate) return false
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const due = new Date(dueDate)
    due.setHours(0, 0, 0, 0)
    return due.getTime() === today.getTime()
}

function showToast(message, type = 'success') {
    toastMessage.textContent = message
    toast.className = `toast ${type}`
    toast.classList.add('show')

    setTimeout(() => {
        toast.classList.remove('show')
    }, 3000)
}

// Task management functions
function addTask() {
    const title = addInput.value.trim()
    if (!title) return flash(addInput)

    const task = {
        id: uid(),
        title,
        description: '',
        priority: prioritySelect.value,
        category: categorySelect.value,
        due: dueInput.value || null,
        timeEstimate: timeEstimate.value ? parseInt(timeEstimate.value) : null,
        status: 'pending',
        subtasks: [],
        recurrence: 'none',
        created: Date.now(),
        completedAt: null
    }

    tasks.unshift(task)
    save()
    render()
    clearForm()
    showToast('Task added successfully')
}

function clearForm() {
    addInput.value = ''
    dueInput.value = ''
    timeEstimate.value = ''
    prioritySelect.value = 'Medium'
    categorySelect.value = 'Personal'
}

function toggleComplete(id) {
    tasks = tasks.map(t => {
        if (t.id === id) {
            const newStatus = t.status === 'completed' ? 'pending' : 'completed'
            return {
                ...t,
                status: newStatus,
                completedAt: newStatus === 'completed' ? Date.now() : null
            }
        }
        return t
    })
    save()
    render()
}

function toggleSubtaskComplete(taskId, subtaskIndex) {
    tasks = tasks.map(t => {
        if (t.id === taskId) {
            const updatedSubtasks = [...t.subtasks]
            updatedSubtasks[subtaskIndex] = {
                ...updatedSubtasks[subtaskIndex],
                completed: !updatedSubtasks[subtaskIndex].completed
            }
            return { ...t, subtasks: updatedSubtasks }
        }
        return t
    })
    save()
    render()
}

function deleteTask(id) {
    // Remove confirmation dialog and delete directly
    tasks = tasks.filter(t => t.id !== id)
    save()
    render()
    showToast('Task deleted successfully')
}

function editTask(id) {
    currentEditingTask = tasks.find(t => t.id === id)
    if (!currentEditingTask) return

    modalTitle.textContent = 'Edit Task'
    modalTaskTitle.value = currentEditingTask.title
    modalTaskDescription.value = currentEditingTask.description || ''
    modalTaskPriority.value = currentEditingTask.priority
    modalTaskCategory.value = currentEditingTask.category
    modalTaskDue.value = currentEditingTask.due || ''
    modalTaskTime.value = currentEditingTask.timeEstimate || ''
    modalTaskRecurrence.value = currentEditingTask.recurrence || 'none'

    // Render subtasks
    modalSubtasks.innerHTML = ''
    currentEditingTask.subtasks.forEach((subtask, index) => {
        const subtaskEl = document.createElement('div')
        subtaskEl.className = 'subtask'
        subtaskEl.innerHTML = `
          <input type="text" class="input" value="${subtask.title}" style="flex: 1;" data-index="${index}">
          <button class="icon-btn delete-subtask" data-index="${index}">
            <i class="fas fa-trash"></i>
          </button>
        `
        modalSubtasks.appendChild(subtaskEl)
    })

    taskModal.classList.add('active')
}

function saveTask() {
    if (!currentEditingTask) return

    const title = modalTaskTitle.value.trim()
    if (!title) {
        flash(modalTaskTitle)
        return
    }

    tasks = tasks.map(t => {
        if (t.id === currentEditingTask.id) {
            // Collect subtasks from modal
            const subtaskInputs = modalSubtasks.querySelectorAll('input[type="text"]')
            const subtasks = Array.from(subtaskInputs).map(input => ({
                title: input.value.trim(),
                completed: false
            })).filter(subtask => subtask.title)

            return {
                ...t,
                title,
                description: modalTaskDescription.value,
                priority: modalTaskPriority.value,
                category: modalTaskCategory.value,
                due: modalTaskDue.value || null,
                timeEstimate: modalTaskTime.value ? parseInt(modalTaskTime.value) : null,
                subtasks,
                recurrence: modalTaskRecurrence.value
            }
        }
        return t
    })

    save()
    render()
    taskModal.classList.remove('active')
    currentEditingTask = null
    showToast('Task updated successfully')
}

function addSubtask() {
    const subtaskEl = document.createElement('div')
    subtaskEl.className = 'subtask'
    subtaskEl.innerHTML = `
        <input type="text" class="input" placeholder="Subtask title" style="flex: 1;">
        <button class="icon-btn delete-subtask">
          <i class="fas fa-trash"></i>
        </button>
      `
    modalSubtasks.appendChild(subtaskEl)
}

function deleteSubtask(index) {
    if (currentEditingTask) {
        const updatedSubtasks = [...currentEditingTask.subtasks]
        updatedSubtasks.splice(index, 1)
        currentEditingTask.subtasks = updatedSubtasks
        renderModalSubtasks()
    }
}

function renderModalSubtasks() {
    modalSubtasks.innerHTML = ''
    if (currentEditingTask) {
        currentEditingTask.subtasks.forEach((subtask, index) => {
            const subtaskEl = document.createElement('div')
            subtaskEl.className = 'subtask'
            subtaskEl.innerHTML = `
            <input type="text" class="input" value="${subtask.title}" style="flex: 1;" data-index="${index}">
            <button class="icon-btn delete-subtask" data-index="${index}">
              <i class="fas fa-trash"></i>
            </button>
          `
            modalSubtasks.appendChild(subtaskEl)
        })
    }
}

function enterFocusMode(taskId) {
    const task = tasks.find(t => t.id === taskId)
    if (!task) return

    focusTaskTitle.textContent = task.title
    focusTaskDescription.textContent = task.description || 'No description'
    focusMode.classList.add('active')
    resetTimer()
}

function startTimer() {
    if (isTimerRunning) return
    isTimerRunning = true
    timerInterval = setInterval(updateTimer, 1000)
}

function pauseTimer() {
    isTimerRunning = false
    clearInterval(timerInterval)
}

function resetTimer() {
    pauseTimer()
    timerSeconds = parseInt(timerMinutesInput.value) * 60
    updateTimerDisplay()
}

function updateTimer() {
    if (timerSeconds <= 0) {
        pauseTimer()
        alert('Pomodoro session completed! Take a break.')
        return
    }

    timerSeconds--
    updateTimerDisplay()
}

function updateTimerDisplay() {
    const minutes = Math.floor(timerSeconds / 60)
    const seconds = timerSeconds % 60
    timerEl.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
}

function exitFocusMode() {
    focusMode.classList.remove('active')
    pauseTimer()
}

function toggleTheme() {
    document.body.classList.toggle('dark-mode')
    const isDark = document.body.classList.contains('dark-mode')
    themeToggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>'
    themeToggle.title = isDark ? 'Switch to light mode' : 'Switch to dark mode'
}

function flash(el) {
    el.style.outline = '2px solid rgba(37,99,235,0.2)'
    setTimeout(() => el.style.outline = 'none', 500)
}

// Rendering functions
function render() {
    listEl.innerHTML = ''
    kanbanTodo.innerHTML = ''
    kanbanProgress.innerHTML = ''
    kanbanCompleted.innerHTML = ''

    const query = searchInput.value.trim().toLowerCase()
    let visible = tasks.slice()

    // Apply filters
    if (currentFilter === 'pending') {
        visible = visible.filter(t => t.status === 'pending')
    } else if (currentFilter === 'completed') {
        visible = visible.filter(t => t.status === 'completed')
    } else if (currentFilter === 'today') {
        visible = visible.filter(t => isDueToday(t.due))
    } else if (currentFilter === 'overdue') {
        visible = visible.filter(t => isOverdue(t.due))
    }

    // Apply search
    if (query) {
        visible = visible.filter(t =>
            t.title.toLowerCase().includes(query) ||
            (t.description && t.description.toLowerCase().includes(query))
        )
    }

    // Apply sorting
    visible.sort((a, b) => {
        if (sortNewest) {
            return b.created - a.created
        } else {
            return a.created - b.created
        }
    })

    // Update stats
    updateStats(visible)

    // Show empty state if no tasks
    if (!visible.length) {
        emptyEl.style.display = 'block'
    } else {
        emptyEl.style.display = 'none'
    }

    // Render based on current view
    if (currentView === 'list') {
        visible.forEach(t => listEl.appendChild(createTaskNode(t)))
    } else if (currentView === 'kanban') {
        visible.forEach(t => {
            const taskNode = createTaskNode(t, true)
            if (t.status === 'completed') {
                kanbanCompleted.appendChild(taskNode)
            } else if (t.subtasks.some(st => st.completed)) {
                kanbanProgress.appendChild(taskNode)
            } else {
                kanbanTodo.appendChild(taskNode)
            }
        })
    } else if (currentView === 'calendar') {
        renderCalendar()
    }
}

function updateStats(visibleTasks) {
    const total = tasks.length
    const completed = tasks.filter(t => t.status === 'completed').length
    const pending = total - completed
    const overdue = tasks.filter(t => isOverdue(t.due) && t.status !== 'completed').length
    const dueToday = tasks.filter(t => isDueToday(t.due) && t.status !== 'completed').length
    const completedToday = tasks.filter(t => {
        if (t.status !== 'completed' || !t.completedAt) return false
        const completedDate = new Date(t.completedAt)
        const today = new Date()
        return completedDate.toDateString() === today.toDateString()
    }).length

    totalEl.textContent = total
    compEl.textContent = completed
    pendEl.textContent = pending
    rateEl.textContent = total ? Math.round((completed / total) * 100) + '%' : '0%'

    totalSubEl.textContent = `${overdue} overdue`
    completedSubEl.textContent = `Today: ${completedToday}`
    pendingSubEl.textContent = `Due today: ${dueToday}`

    // Calculate streak (simplified)
    const today = new Date()
    let streak = 0
    for (let i = 0; i < 30; i++) {
        const date = new Date(today)
        date.setDate(date.getDate() - i)
        const tasksCompletedOnDate = tasks.filter(t => {
            if (t.status !== 'completed' || !t.completedAt) return false
            const completedDate = new Date(t.completedAt)
            return completedDate.toDateString() === date.toDateString()
        })
        if (tasksCompletedOnDate.length > 0) {
            streak++
        } else if (i === 0) {
            // Today has no completed tasks yet, continue streak from yesterday
            continue
        } else {
            break
        }
    }
    streakEl.textContent = `Current streak: ${streak} days`
}

function createTaskNode(task, compact = false) {
    const wrap = document.createElement('div')
    wrap.className = `task priority-${task.priority.toLowerCase()} ${task.status === 'completed' ? 'completed' : ''}`

    const left = document.createElement('div')
    left.className = 'left'

    const checkbox = document.createElement('div')
    checkbox.className = `checkbox ${task.status === 'completed' ? 'checked' : ''}`
    checkbox.innerHTML = task.status === 'completed' ? '✓' : ''
    checkbox.addEventListener('click', () => toggleComplete(task.id))

    const content = document.createElement('div')
    content.className = 'task-content'

    const title = document.createElement('div')
    title.className = 'title'
    title.textContent = task.title

    const description = document.createElement('div')
    description.className = 'description'
    description.textContent = task.description || ''

    const meta = document.createElement('div')
    meta.className = 'meta'

    const priorityTag = document.createElement('span')
    priorityTag.className = `tag priority-${task.priority.toLowerCase()}`
    priorityTag.textContent = task.priority

    const categoryTag = document.createElement('span')
    categoryTag.className = 'tag category'
    categoryTag.textContent = task.category

    meta.appendChild(priorityTag)
    meta.appendChild(categoryTag)

    if (task.due) {
        const dueTag = document.createElement('span')
        dueTag.className = `tag ${isOverdue(task.due) ? 'overdue' : ''}`
        dueTag.textContent = formatDate(task.due)
        meta.appendChild(dueTag)
    }

    if (task.timeEstimate) {
        const timeTag = document.createElement('span')
        timeTag.className = 'tag'
        timeTag.textContent = `${task.timeEstimate} min`
        meta.appendChild(timeTag)
    }

    if (task.recurrence !== 'none') {
        const recurTag = document.createElement('span')
        recurTag.className = 'tag recurring'
        recurTag.textContent = task.recurrence
        meta.appendChild(recurTag)
    }

    content.appendChild(title)
    if (!compact && task.description) {
        content.appendChild(description)
    }
    content.appendChild(meta)

    // Subtasks
    if (task.subtasks.length > 0) {
        const subtasksContainer = document.createElement('div')
        subtasksContainer.className = 'subtasks'

        const completedSubtasks = task.subtasks.filter(st => st.completed).length
        const totalSubtasks = task.subtasks.length

        task.subtasks.forEach((subtask, index) => {
            const subtaskEl = document.createElement('div')
            subtaskEl.className = `subtask ${subtask.completed ? 'completed' : ''}`

            const subtaskCheckbox = document.createElement('div')
            subtaskCheckbox.className = `subtask-checkbox ${subtask.completed ? 'checked' : ''}`
            subtaskCheckbox.innerHTML = subtask.completed ? '✓' : ''
            subtaskCheckbox.addEventListener('click', () => toggleSubtaskComplete(task.id, index))

            const subtaskTitle = document.createElement('div')
            subtaskTitle.className = 'subtask-title'
            subtaskTitle.textContent = subtask.title

            subtaskEl.appendChild(subtaskCheckbox)
            subtaskEl.appendChild(subtaskTitle)
            subtasksContainer.appendChild(subtaskEl)
        })

        const progress = document.createElement('div')
        progress.className = 'subtask-progress'
        progress.textContent = `${completedSubtasks}/${totalSubtasks} subtasks completed`

        content.appendChild(subtasksContainer)
        content.appendChild(progress)
    }

    left.appendChild(checkbox)
    left.appendChild(content)

    const actions = document.createElement('div')
    actions.className = 'actions'

    const focusBtn = document.createElement('button')
    focusBtn.className = 'icon-btn'
    focusBtn.title = 'Focus on this task'
    focusBtn.innerHTML = '<i class="fas fa-crosshairs"></i>'
    focusBtn.addEventListener('click', () => enterFocusMode(task.id))

    const editBtn = document.createElement('button')
    editBtn.className = 'icon-btn'
    editBtn.title = 'Edit task'
    editBtn.innerHTML = '<i class="fas fa-edit"></i>'
    editBtn.addEventListener('click', () => editTask(task.id))

    const deleteBtn = document.createElement('button')
    deleteBtn.className = 'icon-btn'
    deleteBtn.title = 'Delete task'
    deleteBtn.innerHTML = '<i class="fas fa-trash"></i>'
    deleteBtn.addEventListener('click', () => deleteTask(task.id))

    actions.appendChild(focusBtn)
    actions.appendChild(editBtn)
    actions.appendChild(deleteBtn)

    wrap.appendChild(left)
    wrap.appendChild(actions)

    return wrap
}

function renderCalendar() {
    // Simplified calendar rendering for demo
    const today = new Date()
    const month = today.getMonth()
    const year = today.getFullYear()

    currentMonthEl.textContent = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

    // Clear previous calendar
    calendarGrid.innerHTML = ''

    // Create day headers
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    days.forEach(day => {
        const dayHeader = document.createElement('div')
        dayHeader.className = 'calendar-day'
        dayHeader.textContent = day
        dayHeader.style.fontWeight = '600'
        calendarGrid.appendChild(dayHeader)
    })

    // Create days
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay.getDay(); i++) {
        const emptyDay = document.createElement('div')
        emptyDay.className = 'calendar-day'
        calendarGrid.appendChild(emptyDay)
    }

    // Add days of the month
    for (let i = 1; i <= daysInMonth; i++) {
        const dayEl = document.createElement('div')
        dayEl.className = 'calendar-day active'

        const dayNumber = document.createElement('div')
        dayNumber.className = 'calendar-day-number'
        dayNumber.textContent = i

        const dayTasks = document.createElement('div')
        dayTasks.className = 'calendar-tasks'

        // Find tasks for this day
        const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${i.toString().padStart(2, '0')}`
        const tasksForDay = tasks.filter(t => t.due === dateStr)

        if (tasksForDay.length > 0) {
            dayEl.classList.add('has-tasks')
            dayTasks.textContent = `${tasksForDay.length} task${tasksForDay.length > 1 ? 's' : ''}`
        }

        dayEl.appendChild(dayNumber)
        dayEl.appendChild(dayTasks)
        calendarGrid.appendChild(dayEl)
    }
}

function switchView(view) {
    currentView = view

    // Update active view button
    qsa('.view-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view)
    })

    // Show/hide views
    listEl.style.display = view === 'list' ? 'flex' : 'none'
    kanbanView.classList.toggle('active', view === 'kanban')
    calendarView.classList.toggle('active', view === 'calendar')

    render()
}

// Event listeners
addBtn.addEventListener('click', addTask)
newTaskBtn.addEventListener('click', () => {
    // Clear the form and focus on the task input
    clearForm()
    addInput.focus()
})
addInput.addEventListener('keydown', e => e.key === 'Enter' && addTask())
clearBtn.addEventListener('click', () => {
    tasks = tasks.filter(t => t.status !== 'completed')
    save()
    render()
    showToast('Completed tasks cleared')
})

searchInput.addEventListener('input', render)

sortBtn.addEventListener('click', () => {
    sortNewest = !sortNewest
    sortBtn.innerHTML = `<i class="fas fa-sort"></i> Sort: ${sortNewest ? 'New → Old' : 'Old → New'}`
    render()
})

// Filter chips
qs('#filterAll').addEventListener('click', () => {
    currentFilter = 'all'
    updateActiveFilter('filterAll')
    render()
})

qs('#filterPending').addEventListener('click', () => {
    currentFilter = 'pending'
    updateActiveFilter('filterPending')
    render()
})

qs('#filterCompleted').addEventListener('click', () => {
    currentFilter = 'completed'
    updateActiveFilter('filterCompleted')
    render()
})

qs('#filterToday').addEventListener('click', () => {
    currentFilter = 'today'
    updateActiveFilter('filterToday')
    render()
})

qs('#filterOverdue').addEventListener('click', () => {
    currentFilter = 'overdue'
    updateActiveFilter('filterOverdue')
    render()
})

function updateActiveFilter(activeId) {
    qsa('.chip').forEach(chip => {
        chip.classList.toggle('active', chip.id === activeId)
    })
}

// View controls
qsa('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view))
})

// Modal events
closeModalBtn.addEventListener('click', () => taskModal.classList.remove('active'))
cancelModalBtn.addEventListener('click', () => taskModal.classList.remove('active'))
saveModalBtn.addEventListener('click', saveTask)
addSubtaskBtn.addEventListener('click', addSubtask)

modalSubtasks.addEventListener('click', e => {
    if (e.target.closest('.delete-subtask')) {
        const index = parseInt(e.target.closest('.delete-subtask').dataset.index)
        deleteSubtask(index)
    }
})

// Focus mode events
focusModeBtn.addEventListener('click', () => {
    const firstPending = tasks.find(t => t.status === 'pending')
    if (firstPending) {
        enterFocusMode(firstPending.id)
    } else {
        alert('No pending tasks to focus on!')
    }
})

startTimerBtn.addEventListener('click', startTimer)
pauseTimerBtn.addEventListener('click', pauseTimer)
resetTimerBtn.addEventListener('click', resetTimer)
exitFocusBtn.addEventListener('click', exitFocusMode)
applyTimerBtn.addEventListener('click', resetTimer)

// Theme toggle
themeToggle.addEventListener('click', toggleTheme)

// Calendar navigation
qs('#prevMonth').addEventListener('click', () => {
    // In a real app, this would navigate to the previous month
    alert('Previous month navigation would be implemented in a full version')
})

qs('#nextMonth').addEventListener('click', () => {
    // In a real app, this would navigate to the next month
    alert('Next month navigation would be implemented in a full version')
})

// Initialize
render()
switchView('list')
updateActiveFilter('filterAll')

// Add some sample tasks if empty
if (tasks.length === 0) {
    const sampleTasks = [
        {
            id: uid(),
            title: 'Complete project proposal',
            description: 'Finish the draft and send for review',
            priority: 'High',
            category: 'Work',
            due: new Date(Date.now() + 86400000).toISOString().split('T')[0],
            timeEstimate: 120,
            status: 'pending',
            subtasks: [
                { title: 'Research competitors', completed: true },
                { title: 'Outline key points', completed: true },
                { title: 'Write first draft', completed: false },
                { title: 'Review and edit', completed: false }
            ],
            recurrence: 'none',
            created: Date.now() - 86400000,
            completedAt: null
        },
        {
            id: uid(),
            title: 'Morning workout',
            description: '30 minutes of cardio and strength training',
            priority: 'Medium',
            category: 'Health',
            due: new Date().toISOString().split('T')[0],
            timeEstimate: 30,
            status: 'pending',
            subtasks: [],
            recurrence: 'daily',
            created: Date.now() - 172800000,
            completedAt: null
        },
        {
            id: uid(),
            title: 'Read industry articles',
            description: 'Catch up on latest trends and news',
            priority: 'Low',
            category: 'Study',
            due: null,
            timeEstimate: 45,
            status: 'completed',
            subtasks: [],
            recurrence: 'weekly',
            created: Date.now() - 259200000,
            completedAt: Date.now() - 86400000
        }
    ]

    tasks = sampleTasks
    save()
    render()
}