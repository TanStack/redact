// @vitest-environment node
import { expect, it } from 'vitest'
import { resolve } from 'node:path'
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { build, createServer } from 'vite'
import type { Plugin } from 'vite'
import { redact } from '@tanstack/redact/vite'

// These unit fixtures supply only the Vite context fields used by each hook.
function findPlugin(plugins: Array<Plugin>, name: string): any {
  const plugin = plugins.find(item => item.name === name)
  expect(plugin).toBeDefined()
  return plugin
}

it.each(['client', 'ssr'] as const)('only substitutes React in the selected %s environment', async selected => {
  const plugins = redact({ environments: [selected], preset: 'nano', packageRoots: { '@tanstack/redact': resolve(import.meta.dirname, '../packages/redact') } })
  const plugin = findPlugin(plugins, 'redact')
  plugin.configResolved({ root: resolve(import.meta.dirname, '..') })
  const config = plugin.config()
  expect(Object.keys(config.environments)).toEqual([selected])
  for (const name of ['client', 'ssr', 'rsc']) {
    const actual = await plugin.resolveId.handler.call({ environment: { name } }, 'react')
    expect(actual !== null).toBe(name === selected)
    expect(plugin.applyToEnvironment({ name })).toBe(name === selected)
  }
  // Vite 5 communicates SSR through hook options instead of an environment.
  expect(await plugin.resolveId.handler.call({}, 'react', undefined, { ssr: true }) !== null).toBe(selected === 'ssr')
  expect(await plugin.resolveId.handler.call({ environment: { name: 'worker', config: { consumer: 'server' } } }, 'react') !== null).toBe(selected === 'ssr')
})

it('keeps native SSR optimizer includes when only the browser uses Redact', () => {
  const plugins = redact({ environments: ['client'] })
  const guard = findPlugin(plugins, 'redact:optimize-deps-guard')
  const config = {
    optimizeDeps: { include: ['react', 'other'] },
    environments: {
      client: { optimizeDeps: { include: ['react', 'other'] } },
      ssr: { optimizeDeps: { include: ['react', 'other'] } },
      rsc: { optimizeDeps: { include: ['react', 'other'] } },
    },
  }
  guard.configResolved(config)
  expect(config.optimizeDeps.include).toEqual(['other'])
  expect(config.environments.client.optimizeDeps.include).toEqual(['other'])
  expect(config.environments.ssr.optimizeDeps.include).toEqual(['react', 'other'])
  expect(config.environments.rsc.optimizeDeps.include).toEqual(['react', 'other'])
})

it('does not swap feature modules in an unselected SSR environment', async () => {
  const plugin = findPlugin(redact({ environments: ['client'], preset: 'nano' }), 'redact')
  const context = { environment: { name: 'ssr' }, resolve() { throw new Error('Native SSR must not be rewritten') } }
  expect(await plugin.resolveId.handler.call(context, './portal', '/package/src/dom/features/index.ts')).toBeNull()
})

it.each([{ selected: 'client', native: true }, { selected: 'ssr', native: false }] as const)('executes the selected $selected runtime in a Vite 5 SSR bundle', async ({ selected, native }) => {
  const root = mkdtempSync(resolve(tmpdir(), 'redact-native-ssr-'))
  try {
    symlinkSync(resolve(import.meta.dirname, '../node_modules'), resolve(root, 'node_modules'), 'dir')
    writeFileSync(resolve(root, 'package.json'), JSON.stringify({ type: 'module' }))
    writeFileSync(resolve(root, 'entry.js'), `import {createElement,createContext} from 'react';import {renderToString} from 'react-dom/server';export default {html:renderToString(createElement('main',null,'SSR')),native:!Object.hasOwn(createContext(null),'_context')}`)
    // Compile the actual source entries so this unit gate also works before a package build.
    const sourcePackage = resolve(root, 'source-package')
    mkdirSync(sourcePackage)
    symlinkSync(resolve(import.meta.dirname, '../packages/redact/src/react'), resolve(sourcePackage, 'react'), 'dir')
    symlinkSync(resolve(import.meta.dirname, '../packages/redact/src/server'), resolve(sourcePackage, 'server'), 'dir')
    writeFileSync(resolve(sourcePackage, 'package.json'), JSON.stringify({ name: '@tanstack/redact', exports: {
      '.': './react/index.ts',
      './server': './server/index.ts',
    } }))
    await build({
      root, configFile: false, logLevel: 'silent',
      plugins: redact({ environments: [selected], resolveFrom: root, packageRoots: { '@tanstack/redact': sourcePackage } }),
      build: { ssr: resolve(root, 'entry.js'), outDir: 'dist', minify: false },
    })
    const output = execFileSync(process.execPath, ['--input-type=module', '-e', "import value from './dist/entry.js';console.log(JSON.stringify(value))"], { cwd: root, encoding: 'utf8' })
    expect(JSON.parse(output)).toEqual({ html: '<main>SSR</main>', native })
  } finally { rmSync(root, { recursive: true, force: true }) }
})

it('leaves the native SSR protocol untouched when adapting a React 18 browser', async () => {
  const root = mkdtempSync(resolve(tmpdir(), 'redact-react18-environment-'))
  try {
    mkdirSync(resolve(root, 'node_modules/react'), { recursive: true })
    writeFileSync(resolve(root, 'node_modules/react/package.json'), JSON.stringify({ version: '18.3.1' }))
    const plugins = redact({ environments: ['client'], resolveFrom: root, packageRoots: { '@tanstack/redact': resolve(import.meta.dirname, '../packages/redact') } })
    const main = findPlugin(plugins, 'redact')
    const compiler = findPlugin(plugins, 'redact:react18')
    main.configResolved({ root })
    const id = await main.resolveId.handler.call({}, 'react')
    const code = "export const version = '19.2.3'; export default { version: '19.2.3' };"
    const require = createRequire(import.meta.url)
    const { parseAst } = createRequire(require.resolve('vite'))('rollup/parseAst')
    expect(compiler.transform.call({ environment: { name: 'ssr' }, parse: parseAst }, code, id)).toBeNull()
    expect(compiler.transform.call({ parse: parseAst }, code, id, { ssr: true })).toBeNull()
    expect(compiler.transform.call({ environment: { name: 'client' }, parse: parseAst }, code, id).code).toContain('18.3.1')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

 it.each(['client', 'ssr'] as const)('keeps canonical imports in the selected %s environment only', async selected => {
  const plugins = redact({ environments: [selected], packageRoots: { '@tanstack/redact': resolve(import.meta.dirname, '../packages/redact') } })
  findPlugin(plugins, 'redact').configResolved({ root: resolve(import.meta.dirname, '..') })
  const hook = findPlugin(plugins, 'redact:canonical-imports').resolveId.handler
  for (const name of ['client', 'ssr', 'rsc']) expect((await hook.call({ environment: { name } }, 'react')) !== null).toBe(name === selected)
  expect(await hook.call({}, 'react', undefined, { ssr: true }) !== null).toBe(selected === 'ssr')
})

it.each([
  { mode: 'production', reactVersion: '19.0.0', serverId: ':fixture-R0:' },
  { mode: 'production', reactVersion: '19.1.0', serverId: '«fixture-R0»' },
  { mode: 'production', reactVersion: undefined, serverId: undefined },
  { mode: 'development', reactVersion: undefined, serverId: undefined },
])('hydrates native server IDs with the client-only replacement in $mode (React $reactVersion)', async ({ mode, reactVersion, serverId }) => {
  const root = mkdtempSync(resolve(tmpdir(), 'redact-native-id-'))
  try {
    const resolutionRoot = resolve(root, 'react-version')
    if (reactVersion) {
      mkdirSync(resolve(resolutionRoot, 'node_modules/react'), { recursive: true })
      writeFileSync(resolve(resolutionRoot, 'node_modules/react/package.json'), JSON.stringify({ version: reactVersion }))
    }
    symlinkSync(resolve(import.meta.dirname, '../node_modules'), resolve(root, 'node_modules'), 'dir')
    const entry = resolve(root, 'entry.js')
    writeFileSync(entry, `
      import { createElement, useId } from 'react'
      import { hydrateRoot } from 'react-dom/client'
      function Field() {
        const id = useId()
        globalThis.hydratedFieldId = id
        return createElement('div', null,
          createElement('label', { htmlFor: id }, 'Email'),
          createElement('input', { id })
        )
      }
      globalThis.startHydration = (container, options) => hydrateRoot(container, createElement(Field), options)
    `)
    const output = await build({
      root, configFile: false, logLevel: 'silent',
      plugins: redact({ environments: ['client'], resolveFrom: reactVersion ? resolutionRoot : root, packageRoots: { '@tanstack/redact': resolve(import.meta.dirname, '../packages/redact') } }),
      define: { 'process.env.NODE_ENV': JSON.stringify(mode) },
      build: { write: false, minify: true, lib: { entry, name: 'Fixture', formats: ['iife'] } },
    })
    const result = [output].flat().find(bundle => 'output' in bundle)
    const chunk = result && 'output' in result ? result.output.find(item => item.type === 'chunk') : undefined
    if (!chunk) throw new Error('Expected a browser bundle')
    const require = createRequire(import.meta.url)
    const nativeReact = createRequire(resolve(import.meta.dirname, '../package.json'))
    const { createElement, useId } = nativeReact('react')
    const { renderToString } = nativeReact('react-dom/server')
    const { JSDOM } = require('jsdom')
    function Field() {
      const id = useId()
      return createElement('div', null, createElement('label', { htmlFor: id }, 'Email'), createElement('input', { id }))
    }
    const identifierPrefix = 'fixture-'
    // Keep the older released server outputs as fixtures without adding runtime dependencies.
    const html = serverId
      ? `<div><label for="${serverId}">Email</label><input id="${serverId}"/></div>`
      : renderToString(createElement(Field), { identifierPrefix })
    const dom = new JSDOM(`<main>${html}</main>`, { runScripts: 'outside-only' })
    try {
      const container = dom.window.document.querySelector('main')
      const input = container.querySelector('input')
      const id = input.id
      const errors: unknown[] = []
      dom.window.eval(chunk.code)
      dom.window.startHydration(container, { identifierPrefix, onRecoverableError: (error: unknown) => errors.push(error) })
      expect(errors).toEqual([])
      expect(container.querySelector('input')).toBe(input)
      expect(input.id).toBe(id)
      expect(container.querySelector('label').htmlFor).toBe(id)
      expect(dom.window.hydratedFieldId).toBe(id)
    } finally { dom.window.close() }
  } finally { rmSync(root, { recursive: true, force: true }) }
})

it.each([
  { environments: undefined, skip: undefined, clientEntry: 'client.js' },
  { environments: ['client'] as const, skip: undefined, clientEntry: 'react-compatible-client.js' },
  { environments: ['client'] as const, skip: ['react-dom/client'], clientEntry: null },
  { environments: ['ssr'] as const, skip: undefined, clientEntry: null },
  { environments: [] as const, skip: undefined, clientEntry: null },
])('limits identifier compatibility to replaced browser imports ($environments, $skip)', async ({ environments, skip, clientEntry }) => {
  const plugin = findPlugin(redact({
    ...(environments ? { environments } : {}),
    ...(skip ? { skip } : {}),
    packageRoots: { '@tanstack/redact': resolve(import.meta.dirname, '../packages/redact') },
  }), 'redact')
  plugin.configResolved({ root: resolve(import.meta.dirname, '..') })
  const hook = plugin.resolveId.handler
  const client = { environment: { name: 'client' } }
  const id = await hook.call(client, 'react-dom/client')
  if (clientEntry) {
    expect(id).toBe(resolve(import.meta.dirname, '../packages/redact/dist/dom', clientEntry))
    expect(await hook.call(client, '@tanstack/redact/dom-client')).toBe(id)
  } else expect(id).toBeNull()
  expect(await hook.call({ environment: { name: 'rsc' } }, 'react-dom/client')).toBeNull()
})

it('serves the React-compatible client entry in Vite development', async () => {
  const root = realpathSync(mkdtempSync(resolve(tmpdir(), 'redact-dev-native-id-')))
  const packageRoot = resolve(import.meta.dirname, '../packages/redact')
  try {
    writeFileSync(resolve(root, 'entry.js'), "export { hydrateRoot } from 'react-dom/client'")
    const server = await createServer({
      root, configFile: false, logLevel: 'silent', server: { middlewareMode: true, hmr: false, fs: { allow: [root, packageRoot] } },
      optimizeDeps: { noDiscovery: true },
      plugins: redact({ environments: ['client'], packageRoots: { '@tanstack/redact': packageRoot } }),
    })
    try {
      const transformed = await server.transformRequest('/entry.js')
      expect(transformed?.code).toContain('/dist/dom/react-compatible-client.js')
    } finally { await server.close() }
  } finally { rmSync(root, { recursive: true, force: true }) }
})
