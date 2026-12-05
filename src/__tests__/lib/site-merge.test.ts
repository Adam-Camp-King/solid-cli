import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileOf, mineOf, readBase, saveBase, WorkingPage } from '../../lib/site-merge';

const page: WorkingPage = {
  page_id: 7, slug: 'about', is_published: true, title: 'About', description: null,
  layout: { sections: [{ id: 's1', type: 'hero', props: { title: 'Hi' } }] },
};

describe('site-merge', () => {
  it('keeps the pulled copy as the base and reads it back', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'solid-base-'));
    saveBase(dir, page);
    expect(readBase(dir, 7)).toEqual(page);
    expect(readBase(dir, 8)).toBeNull();
  });

  it('a file becomes "mine": its title and layout over the base, every other field as pulled', () => {
    const file = fileOf(page);
    file.layout_json = { sections: [{ id: 's1', type: 'hero', props: { title: 'Hello' } }] };
    file.title = 'About us';
    const mine = mineOf(page, file);
    expect(mine.title).toBe('About us');
    expect(mine.layout).toEqual(file.layout_json);
    expect(mine.description).toBeNull();
    expect(mine.page_id).toBe(7);
  });

  it('the file written for a pulled page carries the working layout with piece ids', () => {
    expect(fileOf(page).layout_json).toBe(page.layout);
    expect(fileOf(page)._id).toBe(7);
  });
});
