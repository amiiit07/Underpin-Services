const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

describe('Task API', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('GET /tasks', () => {
    it('should return empty array when no tasks', async () => {
      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it('should return all tasks', async () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      const res = await request(app).get('/tasks');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });
  });

  describe('GET /tasks?status=...', () => {
    it('should filter tasks by status', async () => {
      taskService.create({ title: 'Todo 1', status: 'todo' });
      taskService.create({ title: 'In Progress', status: 'in_progress' });
      taskService.create({ title: 'Todo 2', status: 'todo' });
      const res = await request(app).get('/tasks?status=todo');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body.every(t => t.status === 'todo')).toBe(true);
    });

    it('should return empty array for non-matching status', async () => {
      taskService.create({ title: 'Task', status: 'done' });
      const res = await request(app).get('/tasks?status=todo');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  describe('GET /tasks?page=...&limit=...', () => {
    beforeEach(() => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }
    });

    it('should return paginated results', async () => {
      const res = await request(app).get('/tasks?page=1&limit=5');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(5);
    });

    it('should return different page', async () => {
      const res = await request(app).get('/tasks?page=2&limit=5');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(5);
    });

    it('should handle partial page', async () => {
      const res = await request(app).get('/tasks?page=3&limit=5');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(5);
    });

    it('should use defaults for missing pagination params', async () => {
      const res = await request(app).get('/tasks?page=1');
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(10);
    });
  });

  describe('POST /tasks', () => {
    it('should create a task with valid data', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'New task' });
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.title).toBe('New task');
      expect(res.body.status).toBe('todo');
    });

    it('should create task with all fields', async () => {
      const dueDate = '2025-12-31T23:59:59.000Z';
      const res = await request(app)
        .post('/tasks')
        .send({
          title: 'Full task',
          description: 'Description',
          status: 'in_progress',
          priority: 'high',
          dueDate,
        });
      expect(res.status).toBe(201);
      expect(res.body.description).toBe('Description');
      expect(res.body.status).toBe('in_progress');
      expect(res.body.priority).toBe('high');
      expect(res.body.dueDate).toBe(dueDate);
    });

    it('should return 400 for missing title', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({});
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
    });

    it('should return 400 for empty title', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: '   ' });
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('error');
    });

    it('should return 400 for invalid status', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Task', status: 'invalid' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('status');
    });

    it('should return 400 for invalid priority', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Task', priority: 'invalid' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('priority');
    });

    it('should return 400 for invalid dueDate', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'Task', dueDate: 'not-a-date' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('dueDate');
    });
  });

  describe('PUT /tasks/:id', () => {
    it('should update a task', async () => {
      const task = taskService.create({ title: 'Original' });
      const res = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ title: 'Updated' });
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated');
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app)
        .put('/tasks/non-existent')
        .send({ title: 'Updated' });
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });

    it('should return 400 for empty title', async () => {
      const task = taskService.create({ title: 'Original' });
      const res = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ title: '' });
      expect(res.status).toBe(400);
    });

    it('should return 400 for invalid status', async () => {
      const task = taskService.create({ title: 'Original' });
      const res = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ status: 'invalid' });
      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('should delete a task', async () => {
      const task = taskService.create({ title: 'To delete' });
      const res = await request(app).delete(`/tasks/${task.id}`);
      expect(res.status).toBe(204);
      expect(taskService.findById(task.id)).toBeUndefined();
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app).delete('/tasks/non-existent');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    it('should mark task as complete', async () => {
      const task = taskService.create({ title: 'To complete', priority: 'high' });
      const res = await request(app).patch(`/tasks/${task.id}/complete`);
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('done');
      expect(res.body.completedAt).toBeDefined();
      expect(res.body.priority).toBe('high');
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app).patch('/tasks/non-existent/complete');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });
  });

  describe('PATCH /tasks/:id/assign', () => {
    it('should assign a task to a user', async () => {
      const task = taskService.create({ title: 'To assign' });
      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'John Doe' });
      expect(res.status).toBe(200);
      expect(res.body.assignee).toBe('John Doe');
      expect(res.body.id).toBe(task.id);
    });

    it('should update existing assignee', async () => {
      const task = taskService.create({ title: 'To assign' });
      await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'John' });
      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'Jane' });
      expect(res.status).toBe(200);
      expect(res.body.assignee).toBe('Jane');
    });

    it('should trim whitespace from assignee', async () => {
      const task = taskService.create({ title: 'To assign' });
      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: '  John Doe  ' });
      expect(res.status).toBe(200);
      expect(res.body.assignee).toBe('John Doe');
    });

    it('should return 400 for empty assignee', async () => {
      const task = taskService.create({ title: 'To assign' });
      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: '' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('assignee');
    });

    it('should return 400 for whitespace-only assignee', async () => {
      const task = taskService.create({ title: 'To assign' });
      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: '   ' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('assignee');
    });

    it('should return 400 for missing assignee', async () => {
      const task = taskService.create({ title: 'To assign' });
      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('assignee');
    });

    it('should return 400 for non-string assignee', async () => {
      const task = taskService.create({ title: 'To assign' });
      const res = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 123 });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('assignee');
    });

    it('should return 404 for non-existent task', async () => {
      const res = await request(app)
        .patch('/tasks/non-existent/assign')
        .send({ assignee: 'John' });
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });
  });

  describe('GET /tasks/stats', () => {
    it('should return stats for empty tasks', async () => {
      const res = await request(app).get('/tasks/stats');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ todo: 0, in_progress: 0, done: 0, overdue: 0 });
    });

    it('should return correct counts', async () => {
      taskService.create({ title: 'Todo 1', status: 'todo' });
      taskService.create({ title: 'Todo 2', status: 'todo' });
      taskService.create({ title: 'In Progress', status: 'in_progress' });
      taskService.create({ title: 'Done', status: 'done' });
      const res = await request(app).get('/tasks/stats');
      expect(res.status).toBe(200);
      expect(res.body.todo).toBe(2);
      expect(res.body.in_progress).toBe(1);
      expect(res.body.done).toBe(1);
    });

    it('should count overdue tasks', async () => {
      const pastDate = '2020-01-01T00:00:00.000Z';
      taskService.create({ title: 'Overdue', status: 'todo', dueDate: pastDate });
      taskService.create({ title: 'Future', status: 'todo', dueDate: '2030-01-01T00:00:00.000Z' });
      const res = await request(app).get('/tasks/stats');
      expect(res.body.overdue).toBe(1);
    });
  });
});
