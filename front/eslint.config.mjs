import js from '@eslint/js'
import ts from 'typescript-eslint'
export default ts.config({ignores:['**/.next/**','**/next-env.d.ts','dist/**','node_modules/**']},js.configs.recommended,...ts.configs.recommended,{rules:{'@typescript-eslint/no-explicit-any':'warn'}})
