import { Ajv2020 } from 'ajv/dist/2020.js'

const ajv = new Ajv2020({ allErrors: true }).addKeyword('x-path')

export const validator = <T>(schema: object) => {
  const matches = ajv.compile<T>(schema)

  return (value: unknown, fileName: string): T => {
    if (!matches(value)) throw new Error(`Invalid ${fileName}\n${JSON.stringify(matches.errors, null, 2)}`)
    return value
  }
}
