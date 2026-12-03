// Tests du formulaire d'ajout de tâche : validation des champs et création de la tâche
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import TaskForm from './TaskForm.jsx'
import { TASK_STATUS } from '../utils/constants.js'

afterEach(cleanup)

function remplir({ titre = '', date = '' } = {}) {
  fireEvent.change(screen.getByLabelText(/Titre/), { target: { value: titre } })
  fireEvent.change(screen.getByLabelText(/Échéance/), { target: { value: date } })
  fireEvent.click(screen.getByRole('button', { name: /Ajouter la tâche/ }))
}

describe('TaskForm', () => {
  it('refuse un titre vide', () => {
    const onAddTask = vi.fn()
    render(<TaskForm onAddTask={onAddTask} />)
    remplir({ titre: '   ', date: '2026-12-10' })
    expect(screen.getByText('Le titre est obligatoire.')).toBeTruthy()
    expect(onAddTask).not.toHaveBeenCalled()
  })

  it('refuse une échéance vide', () => {
    const onAddTask = vi.fn()
    render(<TaskForm onAddTask={onAddTask} />)
    remplir({ titre: 'Réviser React' })
    expect(screen.getByText("L'échéance est obligatoire.")).toBeTruthy()
    expect(onAddTask).not.toHaveBeenCalled()
  })

  it('crée une tâche « en cours » puis vide le formulaire', () => {
    const onAddTask = vi.fn()
    render(<TaskForm onAddTask={onAddTask} />)
    remplir({ titre: '  Réviser React  ', date: '2026-12-10' })
    expect(onAddTask).toHaveBeenCalledTimes(1)
    expect(onAddTask.mock.calls[0][0]).toMatchObject({
      title: 'Réviser React',
      dueDate: '2026-12-10',
      status: TASK_STATUS.EN_COURS,
    })
    expect(screen.getByLabelText(/Titre/).value).toBe('')
  })
})
