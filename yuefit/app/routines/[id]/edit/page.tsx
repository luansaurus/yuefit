import { use } from 'react'
import RoutineForm from '@/components/RoutineForm'

export default function EditRoutinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  
  return <RoutineForm routineId={id} />
}