import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { AddExpenseModal } from '@/components/expenses/AddExpenseModal'
import { ReceiptScannerModal } from '@/components/expenses/ReceiptScannerModal'

const AddTransactionContext = createContext(null)

export function AddTransactionProvider({ children }) {
  const [addOpen, setAddOpen] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [defaultType, setDefaultType] = useState('expense')
  const [prefill, setPrefill] = useState(null)

  const openAdd = useCallback(({ type = 'expense', prefill: data = null } = {}) => {
    setDefaultType(type)
    setPrefill(data)
    setAddOpen(true)
  }, [])

  const closeAdd = useCallback(() => {
    setAddOpen(false)
    setPrefill(null)
  }, [])

  const openScan = useCallback(() => {
    setScanOpen(true)
  }, [])

  const closeScan = useCallback(() => {
    setScanOpen(false)
  }, [])

  const handleExtracted = useCallback(
    (data) => {
      setScanOpen(false)
      setDefaultType('expense')
      setPrefill(data)
      setAddOpen(true)
    },
    [],
  )

  const value = useMemo(
    () => ({ openAdd, openScan, closeAdd, closeScan }),
    [openAdd, openScan, closeAdd, closeScan],
  )

  return (
    <AddTransactionContext.Provider value={value}>
      {children}
      <AddExpenseModal
        open={addOpen}
        onClose={closeAdd}
        defaultType={defaultType}
        initialValues={prefill}
      />
      <ReceiptScannerModal
        open={scanOpen}
        onClose={closeScan}
        onExtracted={handleExtracted}
      />
    </AddTransactionContext.Provider>
  )
}

export function useAddTransaction() {
  const ctx = useContext(AddTransactionContext)
  if (!ctx) {
    throw new Error('useAddTransaction must be used within AddTransactionProvider')
  }
  return ctx
}
