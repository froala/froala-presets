// Froala's official Angular wrapper with the preset's options, in a standalone component. Froala needs the browser, so it
// loads there only (isPlatformBrowser) and the editor shows once its options are made; the package is safe on the server.
import { Component, Inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FroalaEditorModule, FroalaViewModule } from 'angular-froala-wysiwyg';
import { register, options, type EditorOptions } from '@froala/preset-advanced';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-wrapper-editor',
  standalone: true,
  imports: [FroalaEditorModule, FroalaViewModule],
  template: `@if (config(); as c) { <div [froalaEditor]="c" [(froalaModel)]="model"></div> }`
})
export class WrapperEditorComponent implements OnInit {
  config = signal<EditorOptions | null>(null);
  model = '<p>Start writing</p>';

  constructor(@Inject(PLATFORM_ID) private platformId: object) {}

  async ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) return;
    const { default: FroalaEditor } = await import('froala-editor');
    // @ts-ignore, Froala's plugin bundle has no types
    await import('froala-editor/js/plugins.pkgd.min.js');
    register(FroalaEditor);
    this.config.set(options({ view: 'advanced', key: environment.froalaKey }));
  }
}
