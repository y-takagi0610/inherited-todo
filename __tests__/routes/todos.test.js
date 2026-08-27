'use strict';

const request = require('supertest');
const express = require('express');

// DB接続プールをモック --- 実DBには接続しない
jest.mock('../../src/database/connection', () => ({ query: jest.fn() }));
const db = require('../../src/database/connection');

const app = express();
app.use(express.json());
app.use('/todos', require('../../src/api/todo-handler'));

beforeEach(() => {
  db.query.mockClear();
});

// ─────────────────────────────
// GET /todos
// ─────────────────────────────
describe('GET /todos', () => {
  test('正常系: 200と一覧を返す', async () => {
    const rows = [{ id: 1, title: 'Buy Milk', completed: false }];
    db.query.mockResolvedValueOnce({ rows });

    const res = await request(app).get('/todos');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(rows);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('SELECT * FROM todos'),
      []
    );
  });

  test('正常系: completedフィルタが効く', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/todos?completed=true');

    expect(res.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('WHERE completed = $1'),
      [true]
    );
  });

  test('正常系: qパラメータで部分一致検索する（ILIKE使用）', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/todos?q=milk');

    expect(res.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('title ILIKE $1'),
      ['%milk%']
    );
  });

  test('正常系: qが空文字のときは全件返す（フィルタなし）', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/todos?q=');

    expect(res.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('SELECT * FROM todos'),
      []
    );
  });

  test('正常系: completedとqを組み合わせて絞り込める', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/todos?completed=false&q=book');

    expect(res.status).toBe(200);
    expect(db.query).toHaveBeenCalledWith(
      expect.stringContaining('WHERE completed = $1 AND title ILIKE $2'),
      [false, '%book%']
    );
  });

  test('異常系: DBエラー時に500を返す', async () => {
    db.query.mockRejectedValueOnce(new Error('DB down'));

    const res = await request(app).get('/todos');

    expect(res.status).toBe(500);
    expect(res.body).toHaveProperty('error');
  });
});

// ─────────────────────────────
// GET /todos/:id
// ─────────────────────────────
describe('GET /todos/:id', () => {
  test('正常系: 存在するIDのTODOを200で返す', async () => {
    const row = { id: 1, title: 'Buy Milk', completed: false };
    db.query.mockResolvedValueOnce({ rows: [row] });

    const res = await request(app).get('/todos/1');

    expect(res.status).toBe(200);
    expect(res.body).toEqual(row);
  });

  test('異常系: 存在しないIDの場合404を返す', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).get('/todos/999');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });

  test('異常系: DBエラー時に500を返す', async () => {
    db.query.mockRejectedValueOnce(new Error('DB down'));

    const res = await request(app).get('/todos/1');

    expect(res.status).toBe(500);
  });
});

// ─────────────────────────────
// POST /todos
// ─────────────────────────────
describe('POST /todos', () => {
  test('正常系: TODOを作成して201を返す', async () => {
    const created = { id: 1, title: 'New Task', completed: false };
    db.query.mockResolvedValueOnce({ rows: [created] });

    const res = await request(app).post('/todos').send({ title: 'New Task' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(created);
  });

  test('異常系: titleが空の場合400を返す', async () => {
    const res = await request(app).post('/todos').send({ title: '' });

    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('異常系: titleがない場合400を返す', async () => {
    const res = await request(app).post('/todos').send({});

    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('異常系: DBエラー時に500を返す', async () => {
    db.query.mockRejectedValueOnce(new Error('DB down'));

    const res = await request(app).post('/todos').send({ title: 'x' });

    expect(res.status).toBe(500);
  });
});

// ─────────────────────────────
// PATCH /todos/:id
// ─────────────────────────────
describe('PATCH /todos/:id', () => {
  test('正常系: titleを更新して200を返す', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1, title: 'old', completed: false }] })
      .mockResolvedValueOnce({ rows: [{ id: 1, title: 'new', completed: false }] });

    const res = await request(app).patch('/todos/1').send({ title: 'new' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('new');
  });

  test('正常系: completedを更新して200を返す', async () => {
    db.query
      .mockResolvedValueOnce({ rows: [{ id: 1, title: 'old', completed: false }] })
      .mockResolvedValueOnce({ rows: [{ id: 1, title: 'old', completed: true }] });

    const res = await request(app).patch('/todos/1').send({ completed: true });

    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  test('異常系: 更新項目が何もない場合400を返す', async () => {
    const res = await request(app).patch('/todos/1').send({});

    expect(res.status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
  });

  test('異常系: 存在しないIDの場合404を返す', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).patch('/todos/999').send({ title: 'x' });

    expect(res.status).toBe(404);
  });

  test('異常系: DBエラー時に500を返す', async () => {
    db.query.mockRejectedValueOnce(new Error('DB down'));

    const res = await request(app).patch('/todos/1').send({ title: 'x' });

    expect(res.status).toBe(500);
  });
});

// ─────────────────────────────
// DELETE /todos/:id
// ─────────────────────────────
describe('DELETE /todos/:id', () => {
  test('正常系: 削除して204を返す', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 1 });

    const res = await request(app).delete('/todos/1');

    expect(res.status).toBe(204);
  });

  test('異常系: 存在しないIDの場合404を返す', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 0 });

    const res = await request(app).delete('/todos/999');

    expect(res.status).toBe(404);
  });

  test('異常系: DBエラー時に500を返す', async () => {
    db.query.mockRejectedValueOnce(new Error('DB down'));

    const res = await request(app).delete('/todos/1');

    expect(res.status).toBe(500);
  });
});
