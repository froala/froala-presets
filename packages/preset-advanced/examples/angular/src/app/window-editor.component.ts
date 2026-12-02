// The whole window in a standalone component: mount in the browser once the element is there, destroy with the component.
import { AfterViewInit, Component, ElementRef, Inject, OnDestroy, PLATFORM_ID, ViewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { mount, type PresetInstance } from '@froala/preset-advanced';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-window-editor',
  standalone: true,
  template: '<div #host></div>'
})
export class WindowEditorComponent implements AfterViewInit, OnDestroy {
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLElement>;
  private app: PresetInstance | null = null;
  private gone = false;

  constructor(@Inject(PLATFORM_ID) private platformId: object) {}

  async ngAfterViewInit() {
    if (!isPlatformBrowser(this.platformId)) return;
    const { default: FroalaEditor } = await import('froala-editor');
    // @ts-ignore, Froala's plugin bundle has no types
    await import('froala-editor/js/plugins.pkgd.min.js');
    if (this.gone) return; /* the component went while Froala loaded */
    this.app = mount(this.host.nativeElement, { FroalaEditor, key: environment.froalaKey, view: 'advanced' });
  }

  ngOnDestroy() {
    this.gone = true;
    this.app?.destroy();
  }
}
