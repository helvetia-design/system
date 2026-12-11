export type PaginationControlType = 'page' | 'dots'

export type PaginationControl = {
  type: PaginationControlType
  label: string
  active: boolean
}

export function generatePaginationControl(value: number, totalPages: number, pageRange: number): PaginationControl[] {
  if (value > totalPages || value < 0) {
    value = 1
  }

  if (totalPages <= 0) {
    return []
  }

  if (pageRange < 0) {
    pageRange = 2
  }

  const page = (i: number): PaginationControl => ({ type: 'page', label: i.toString(), active: i === value })
  const dots = (): PaginationControl => ({ type: 'dots', label: '...', active: false })
  const pages = (from: number, to: number): PaginationControl[] => {
    const result: PaginationControl[] = []
    for (let i = from; i <= to; i++) {
      result.push(page(i))
    }
    return result
  }

  const numberOfPages = 5 + pageRange * 2

  if (totalPages <= numberOfPages) {
    return pages(1, totalPages)
  }
  if (value <= numberOfPages - 2 - pageRange) {
    return [...pages(1, numberOfPages - 2), dots(), page(totalPages)]
  }
  if (value >= totalPages - 2 - pageRange) {
    return [page(1), dots(), ...pages(totalPages - numberOfPages + 3, totalPages)]
  }
  const current = Number(value)
  return [page(1), dots(), ...pages(current - pageRange, current + pageRange), dots(), page(totalPages)]
}
