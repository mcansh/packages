type Dict<T> = Record<string, T>
type OptionalDict<T> = Dict<T | undefined>

export type SafeOptionalDict = OptionalDict<string>
