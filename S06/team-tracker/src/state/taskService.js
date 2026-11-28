import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { API_URL } from '../settings.js'

export const service = createApi({
  reducerPath: 'taskService',
  baseQuery: fetchBaseQuery({ baseUrl: API_URL }),
  tagTypes: ['Task', 'UserTasks'],
  keepUnusedDataFor: 60,
  endpoints: build => ({
    getTasks: build.query({
      query: params => ({ url: '/tasks', params }),
      providesTags: (tasks = [], _error, { userId }) => [
        { type: 'UserTasks', id: userId },
        ...tasks.map(task => ({ type: 'Task', id: task.id })),
      ],
    }),
    getTask: build.query({
      query: id => '/tasks/' + encodeURIComponent(id),
      providesTags: (_task, _error, id) => [{ type: 'Task', id }],
    }),
    addTask: build.mutation({
      query: body => ({ url: '/tasks', method: 'POST', body }),
      invalidatesTags: (_task, error, { userId }) => error ? [] : [{ type: 'UserTasks', id: userId }],
    }),
    updateTask: build.mutation({
      query: ({ id, ...body }) => ({ url: '/tasks/' + encodeURIComponent(id), method: 'PATCH', body }),
      invalidatesTags: (task, error, { id }) => error ? [] : [
        { type: 'Task', id },
        { type: 'UserTasks', id: task.userId },
      ],
    }),
    deleteTask: build.mutation({
      query: ({ id }) => ({ url: '/tasks/' + encodeURIComponent(id), method: 'DELETE' }),
      invalidatesTags: (_task, error, { id, userId }) => error ? [] : [
        { type: 'Task', id },
        { type: 'UserTasks', id: userId },
      ],
    }),
  }),
})

export const { useGetTasksQuery, useGetTaskQuery, useAddTaskMutation, useUpdateTaskMutation, useDeleteTaskMutation } = service
