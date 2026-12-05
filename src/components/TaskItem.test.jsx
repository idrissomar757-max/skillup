// Tests de la modification d'une tâche et du message d'annulation après suppression
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import TaskItem from './TaskItem.jsx'
import UndoToast from './UndoToast.jsx'
import { TASK_STATUS } from '../utils/constants.js'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const TACHE = {
  id: 't1',
  title: 'Réviser React',
  description: 'Hooks',
  dueDate: '2026-12-10',
  status: TASK_STATUS.EN_COURS,
}

function ouvrirEdition(onUpdate = vi.fn()) {
  render(<TaskItem task={TACHE} onToggleStatus={vi.fn()} onDelete={vi.fn()} onUpdate={onUpdate} />)
  fireEvent.click(screen.getByRole('button', { name: /Modifier la tâche/ }))
  return onUpdate
}

describe('TaskItem — modification', () => {
  it('enregistre les champs modifiés', () => {
    const onUpdate = ouvrirEdition()
    fireEvent.change(screen.getByLabelText('Titre'), { target: { value: '  Réviser Vue  ' } })
    fireEvent.change(screen.getByLabelText('Échéance'), { target: { value: '2026-12-20' } })
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer/ }))
    expect(onUpdate).toHaveBeenCalledWith('t1', {
      title: 'Réviser Vue',
      description: 'Hooks',
      dueDate: '2026-12-20',
    })
  })

  it('refuse un titre vide', () => {
    const onUpdate = ouvrirEdition()
    fireEvent.change(screen.getByLabelText('Titre'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer/ }))
    expect(screen.getByText('Le titre est obligatoire.')).toBeTruthy()
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('annule sans rien enregistrer', () => {
    const onUpdate = ouvrirEdition()
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(onUpdate).not.toHaveBeenCalled()
    expect(screen.getByText('Réviser React')).toBeTruthy()
  })

  it("n'affiche pas le bouton modifier sans onUpdate", () => {
    render(<TaskItem task={TACHE} onToggleStatus={vi.fn()} onDelete={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /Modifier la tâche/ })).toBeNull()
  })
})

describe('UndoToast', () => {
  it('appelle onUndo puis se ferme seul après 6 s', () => {
    vi.useFakeTimers()
    const onUndo = vi.fn()
    const onDismiss = vi.fn()
    render(<UndoToast message="Tâche supprimée." onUndo={onUndo} onDismiss={onDismiss} />)
    fireEvent.click(screen.getByRole('button', { name: /Rétablir/ }))
    expect(onUndo).toHaveBeenCalledTimes(1)
    act(() => vi.advanceTimersByTime(6000))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})
