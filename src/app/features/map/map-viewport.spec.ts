import { MapViewport } from './map-viewport';

describe('Mapa: visor (cámara compartida por el editor y la vista)', () => {
  const svg = { setPointerCapture: jasmine.createSpy('capture') } as unknown as SVGSVGElement;
  const ev = (button: number, x = 0, y = 0) => ({ button, clientX: x, clientY: y, pointerId: 1, preventDefault: () => undefined }) as PointerEvent;

  it('solo los botones configurados mueven la vista', () => {
    const vp = new MapViewport(() => null);
    expect(vp.panStart(ev(0), svg)).toBeFalse();
    expect(vp.panStart(ev(2), svg)).toBeTrue();
  });

  it('un clic sin arrastre no mueve ni captura; arrastrar mueve y marca que hubo arrastre', () => {
    const vp = new MapViewport(() => null, [0]);
    vp.camera.set({ x: 0, y: 0, zoom: 2 });
    vp.panStart(ev(0, 100, 100), svg);
    vp.panMove(ev(0, 102, 101));
    expect(svg.setPointerCapture).not.toHaveBeenCalled();
    vp.panEnd();
    expect(vp.dragged).toBeFalse();

    vp.panStart(ev(0, 100, 100), svg);
    vp.panMove(ev(0, 140, 80));
    expect(vp.panning()).toBeTrue();
    expect(vp.camera()).toEqual({ x: -20, y: 10, zoom: 2 });
    expect(vp.panEnd()).toBeTrue();
    expect(vp.dragged).toBeTrue();
    expect(vp.panning()).toBeFalse();
    expect(vp.panMove(ev(0, 0, 0))).toBeFalse();
  });

  it('el zoom de los botones va hacia el centro de lo que se ve', () => {
    const vp = new MapViewport(() => null);
    vp.screen.set({ w: 400, h: 200 });
    vp.camera.set({ x: 0, y: 0, zoom: 1 });
    vp.zoomBy(1);
    const v = vp.view();
    expect(v.x + v.w / 2).toBeCloseTo(200);
    expect(v.y + v.h / 2).toBeCloseTo(100);
    expect(vp.viewBox()).toBe(`${v.x} ${v.y} ${v.w} ${v.h}`);
  });
});
