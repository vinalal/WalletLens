import { useState } from 'react'

export function useConfirm() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')

  const confirm = (nextMessage: string) => {
    setMessage(nextMessage)
    setOpen(true)
    return Promise.resolve(window.confirm(nextMessage))
  }

  return { open, message, confirm, setOpen }
}