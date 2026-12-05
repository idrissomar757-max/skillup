// Tests du formulaire d'ajout de tâche : validation des champs et création de la tâche
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import TaskForm from './TaskForm.jsx'
import { TASK_STATUS } from '../utils/constants.js'

afterEach(cleanup)

// Échéances fixes loin du jour courant : le test ne dépend pas de la date d'exécution
const DATE_FUTURE = '2099-12-10'
const DATE_PASSEE = '2000-01-15'

function remplir({ titre = '', date = '' } = {}) {
  fireEvent.change(screen.getByLabelText(/Titre/), { target: { value: titre } })
  fireEvent.change(screen.getByLabelText(/Échéance/), { target: { value: date } })
  fireEvent.click(screen.getByRole('button', { name: /Ajouter la tâche/ }))
}

describe('TaskForm', () => {
  it('refuse un titre vide', () => {
    const onAddTask = vi.fn()
    render(<TaskForm onAddTask={onAddTask} />)
    remplir({ titre: '   ', date: DATE_FUTURE })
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
    remplir({ titre: '  Réviser React  ', date: DATE_FUTURE })
    expect(onAddTask).toHaveBeenCalledTimes(1)
    expect(onAddTask.mock.calls[0][0]).toMatchObject({
      title: 'Réviser React',
      dueDate: DATE_FUTURE,
      status: TASK_STATUS.EN_COURS,
    })
    expect(screen.getByLabelText(/Titre/).value).toBe('')
  })

  it('refuse une échéance déjà passée', () => {
    const onAddTask = vi.fn()
    render(<TaskForm onAddTask={onAddTask} />)
    remplir({ titre: 'Réviser React', date: DATE_PASSEE })
    expect(screen.getByText("L'échéance ne peut pas être dans le passé.")).toBeTruthy()
    expect(onAddTask).not.toHaveBeenCalled()
  })
})
