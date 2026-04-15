const taskService = require('../src/services/taskService');

describe('taskService', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('create', () => {
    it('should create a task with required fields', () => {
      const task = taskService.create({ title: 'Test task' });
      expect(task).toHaveProperty('id');
      expect(task.title).toBe('Test task');
      expect(task.description).toBe('');
      expect(task.status).toBe('todo');
      expect(task.priority).toBe('medium');
      expect(task.dueDate).toBeNull();
      expect(task.completedAt).toBeNull();
      expect(task.createdAt).toBeDefined();
    });

    it('should create a task with all fields', () => {
      const dueDate = '2025-12-31T23:59:59.000Z';
      const task = taskService.create({
        title: 'Full task',
        description: 'Description',
        status: 'in_progress',
        priority: 'high',
        dueDate,
      });
      expect(task.title).toBe('Full task');
      expect(task.description).toBe('Description');
      expect(task.status).toBe('in_progress');
      expect(task.priority).toBe('high');
      expect(task.dueDate).toBe(dueDate);
    });

    it('should generate unique IDs', () => {
      const task1 = taskService.create({ title: 'Task 1' });
      const task2 = taskService.create({ title: 'Task 2' });
      expect(task1.id).not.toBe(task2.id);
    });
  });

  describe('getAll', () => {
    it('should return all tasks', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      const tasks = taskService.getAll();
      expect(tasks).toHaveLength(2);
    });

    it('should return empty array when no tasks', () => {
      expect(taskService.getAll()).toEqual([]);
    });

    it('should return a copy, not the original array', () => {
      taskService.create({ title: 'Task 1' });
      const tasks = taskService.getAll();
      tasks.push({ fake: 'task' });
      expect(taskService.getAll()).toHaveLength(1);
    });
  });

  describe('findById', () => {
    it('should find a task by id', () => {
      const created = taskService.create({ title: 'Find me' });
      const found = taskService.findById(created.id);
      expect(found).toEqual(created);
    });

    it('should return undefined for non-existent id', () => {
      const found = taskService.findById('non-existent-id');
      expect(found).toBeUndefined();
    });
  });

  describe('getByStatus', () => {
    it('should filter tasks by status', () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'in_progress' });
      taskService.create({ title: 'Task 3', status: 'todo' });
      const todoTasks = taskService.getByStatus('todo');
      expect(todoTasks).toHaveLength(2);
    });

    it('should return empty array for status with no tasks', () => {
      taskService.create({ title: 'Task 1', status: 'done' });
      const todoTasks = taskService.getByStatus('todo');
      expect(todoTasks).toEqual([]);
    });
  });

  describe('getPaginated', () => {
    beforeEach(() => {
      for (let i = 1; i <= 25; i++) {
        taskService.create({ title: `Task ${i}` });
      }
    });

    it('should return first page with default limit', () => {
      const tasks = taskService.getPaginated(1, 10);
      expect(tasks).toHaveLength(10);
      expect(tasks[0].title).toBe('Task 1');
      expect(tasks[9].title).toBe('Task 10');
    });

    it('should return second page correctly', () => {
      const tasks = taskService.getPaginated(2, 10);
      expect(tasks).toHaveLength(10);
      expect(tasks[0].title).toBe('Task 11');
      expect(tasks[9].title).toBe('Task 20');
    });

    it('should return last page with remaining items', () => {
      const tasks = taskService.getPaginated(3, 10);
      expect(tasks).toHaveLength(5);
      expect(tasks[0].title).toBe('Task 21');
      expect(tasks[4].title).toBe('Task 25');
    });

    it('should return empty array for page beyond data', () => {
      const tasks = taskService.getPaginated(10, 10);
      expect(tasks).toHaveLength(0);
    });
  });

  describe('getStats', () => {
    it('should return zero counts for empty tasks', () => {
      const stats = taskService.getStats();
      expect(stats).toEqual({ todo: 0, in_progress: 0, done: 0, overdue: 0 });
    });

    it('should count tasks by status', () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'todo' });
      taskService.create({ title: 'Task 3', status: 'in_progress' });
      taskService.create({ title: 'Task 4', status: 'done' });
      const stats = taskService.getStats();
      expect(stats.todo).toBe(2);
      expect(stats.in_progress).toBe(1);
      expect(stats.done).toBe(1);
    });

    it('should count overdue tasks', () => {
      const pastDate = '2020-01-01T00:00:00.000Z';
      taskService.create({ title: 'Overdue', status: 'todo', dueDate: pastDate });
      taskService.create({ title: 'Not overdue', status: 'todo' });
      taskService.create({ title: 'Done but overdue', status: 'done', dueDate: pastDate });
      const stats = taskService.getStats();
      expect(stats.overdue).toBe(1);
    });
  });

  describe('update', () => {
    it('should update task fields', () => {
      const created = taskService.create({ title: 'Original' });
      const updated = taskService.update(created.id, { title: 'Updated' });
      expect(updated.title).toBe('Updated');
      expect(updated.id).toBe(created.id);
    });

    it('should return null for non-existent id', () => {
      const result = taskService.update('non-existent', { title: 'Test' });
      expect(result).toBeNull();
    });

    it('should preserve unchanged fields', () => {
      const created = taskService.create({ title: 'Original', priority: 'high' });
      const updated = taskService.update(created.id, { title: 'Updated' });
      expect(updated.priority).toBe('high');
    });
  });

  describe('remove', () => {
    it('should delete a task', () => {
      const created = taskService.create({ title: 'To delete' });
      const result = taskService.remove(created.id);
      expect(result).toBe(true);
      expect(taskService.findById(created.id)).toBeUndefined();
    });

    it('should return false for non-existent id', () => {
      const result = taskService.remove('non-existent');
      expect(result).toBe(false);
    });
  });

  describe('completeTask', () => {
    it('should mark task as done and set completedAt', () => {
      const created = taskService.create({ title: 'To complete', priority: 'high' });
      const completed = taskService.completeTask(created.id);
      expect(completed.status).toBe('done');
      expect(completed.completedAt).toBeDefined();
      expect(completed.priority).toBe('high');
    });

    it('should return null for non-existent id', () => {
      const result = taskService.completeTask('non-existent');
      expect(result).toBeNull();
    });
  });

  describe('assignTask', () => {
    it('should assign a task to a user', () => {
      const created = taskService.create({ title: 'To assign' });
      const result = taskService.assignTask(created.id, 'John Doe');
      expect(result.assignee).toBe('John Doe');
    });

    it('should update existing assignee', () => {
      const created = taskService.create({ title: 'To assign' });
      taskService.assignTask(created.id, 'John');
      const result = taskService.assignTask(created.id, 'Jane');
      expect(result.assignee).toBe('Jane');
    });

    it('should return null for non-existent id', () => {
      const result = taskService.assignTask('non-existent', 'John');
      expect(result).toBeNull();
    });
  });
});
