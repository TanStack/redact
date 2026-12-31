import React from 'react';
import { hydrateRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';

function hydrateDocument(extra: boolean, suppress = false) {
    const doc = new DOMParser().parseFromString(
        '<!doctype html><html lang="en" class="app" data-something="matching"><head></head><body><main>Home</main></body></html>',
        'text/html',
    );
    const original = doc.documentElement;
    if (extra) original.setAttribute('data-extra', 'true');
    const recoverable = vi.fn();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
        root = hydrateRoot(
            doc,
            <html lang="en" className="app" data-someThing="matching" suppressHydrationWarning={suppress}>
                <head />
                <body><main>Home</main></body>
            </html>,
            { onRecoverableError: recoverable },
        );
        expect(doc.documentElement).toBe(original);
        expect(doc.documentElement.getAttribute('data-extra')).toBe(extra ? 'true' : null);
        expect(recoverable).not.toHaveBeenCalled();
        return error.mock.calls.map(args => args.map(String).join(' '));
    } finally {
        root?.unmount();
        error.mockRestore();
    }
}

it('keeps matching document attributes quiet', () => {
    expect(hydrateDocument(false)).toEqual([]);
});

it('identifies unexpected document attributes without recovering or removing them', () => {
    const calls = hydrateDocument(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain('<html>');
    expect(calls[0]).toContain('data-extra="true"');
});

it('honors suppressHydrationWarning for extra attributes', () => {
    expect(hydrateDocument(true, true)).toEqual([]);
});

it('does not warn for Server Action form and button transport attributes', () => {
    const doc = new DOMParser().parseFromString(
        '<!doctype html><html><head></head><body><form action="/submit" enctype="multipart/form-data" method="post" target="_self"><button name="$ACTION_REF_1" formaction="/submit" formenctype="multipart/form-data" formmethod="post" formtarget="_self"><input type="hidden" name="$ACTION_1:0" value="bound">Submit</button></form></body></html>',
        'text/html',
    );
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
        root = hydrateRoot(doc, <html><head /><body><form action={() => {}}><button formAction={() => {}}>Submit</button></form></body></html>);
        expect(error).not.toHaveBeenCalled();
        expect(doc.querySelector('button')?.getAttribute('name')).toBe('$ACTION_REF_1');
    } finally {
        root?.unmount();
        error.mockRestore();
    }
});

it('does not report retained attributes when a descendant hydration mismatch forces recovery', () => {
    const container = document.createElement('div');
    container.innerHTML = '<div data-extra="yes"><b>server</b></div>';
    const original = container.firstChild;
    const recoverable = vi.fn();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
        root = hydrateRoot(container, <div><b>client</b></div>, { onRecoverableError: recoverable });
        expect(recoverable).toHaveBeenCalled();
        expect(container.textContent).toBe('client');
        expect(container.firstChild).not.toBe(original);
        expect(error).not.toHaveBeenCalled();
    } finally {
        root?.unmount();
        error.mockRestore();
    }
});

it('skips attributes that React excludes from mismatch diagnostics', () => {
    const container = document.createElement('div');
    container.innerHTML = '<div value="server" checked selected vt-name="item" style=""></div>';
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
        root = hydrateRoot(container, <div />);
        expect(error).not.toHaveBeenCalled();
    } finally {
        root?.unmount();
        error.mockRestore();
    }
});

it('reports a real extra style attribute', () => {
    const container = document.createElement('div');
    container.innerHTML = '<div style="color:red"></div>';
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
        root = hydrateRoot(container, <div />);
        expect(error.mock.calls.map(args => args.map(String).join(' '))).toEqual([
            expect.stringContaining('style="color:red"'),
        ]);
    } finally {
        root?.unmount();
        error.mockRestore();
    }
});

it('keeps matching string attributes on custom elements quiet', () => {
    const container = document.createElement('div');
    container.innerHTML = '<my-el online="yes"></my-el>';
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
        root = hydrateRoot(container, React.createElement('my-el', { OnLine: 'yes' }));
        expect(error).not.toHaveBeenCalled();
    } finally {
        root?.unmount();
        error.mockRestore();
    }
});

it.each([
    ['card', 'view-transition-class: auto; view-transition-name: card', false],
    ['card', 'view-transition-name: card; view-transition-class: auto', true],
    ['card name', 'view-transition-name: r-Y2FyZCBuYW1l', true],
])('matches React when checking transition styles for %s (%s)', (name, style, warns) => {
    const container = document.createElement('div');
    container.innerHTML = `<div vt-update="auto" vt-name="${name}" style="${style}"></div>`;
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
        root = hydrateRoot(container, <div />);
        expect(error).toHaveBeenCalledTimes(warns ? 1 : 0);
    } finally {
        root?.unmount();
        error.mockRestore();
    }
});
