/**
 * @jest-environment jsdom
 *
 * Guards the route-editor header/footer slot persistence contract.
 *
 * `normaliseSlot` decides what actually gets stored on the route. It must keep
 * a configured slot, and return `null` for an empty slot so an explicitly
 * cleared slot is removed rather than persisted as `{}` (the server merges the
 * input over the existing route).
 */
import { normaliseSlot } from '../ApplicationRoutesPanel';

describe('normaliseSlot', () => {
  it('returns null for missing / non-object slots', () => {
    expect(normaliseSlot(undefined)).toBeNull();
    expect(normaliseSlot(null)).toBeNull();
    expect(normaliseSlot('nope')).toBeNull();
  });

  it('returns null when the slot carries no configuration', () => {
    expect(normaliseSlot({})).toBeNull();
    expect(normaliseSlot({ show: true, title: '', componentFqn: '' })).toBeNull();
    expect(normaliseSlot({ show: null, title: null, componentFqn: null, viewports: null })).toBeNull();
    expect(normaliseSlot({ props: {}, propsMap: {}, viewports: [] })).toBeNull();
  });

  it('keeps a slot that only hides the header', () => {
    expect(normaliseSlot({ show: false })).toMatchObject({ show: false, componentFqn: null });
  });

  it('keeps a slot with a component FQN, normalising the shape', () => {
    expect(normaliseSlot({ componentFqn: 'core.SiteHeader@1.0.0' })).toEqual({
      show: true,
      title: null,
      componentFqn: 'core.SiteHeader@1.0.0',
      props: {},
      propsMap: {},
      viewports: [],
    });
  });

  it('preserves show, title, props and propsMap', () => {
    expect(
      normaliseSlot({
        show: true,
        title: 'Header',
        componentFqn: 'core.SiteHeader@1.0.0',
        props: { sticky: true },
        propsMap: { 'formContext.props.applicationId': 'applicationId' },
      }),
    ).toEqual({
      show: true,
      title: 'Header',
      componentFqn: 'core.SiteHeader@1.0.0',
      props: { sticky: true },
      propsMap: { 'formContext.props.applicationId': 'applicationId' },
      viewports: [],
    });
  });

  it('coerces a non-boolean show to a boolean', () => {
    expect(normaliseSlot({ componentFqn: 'x', show: 'yes' })?.show).toBe(true);
  });

  it('ignores non-object props/propsMap', () => {
    const slot = normaliseSlot({ componentFqn: 'x', props: 'nope', propsMap: 5 });
    expect(slot?.props).toEqual({});
    expect(slot?.propsMap).toEqual({});
  });

  it('keeps a slot that only binds viewport sizes, and shows it on the others', () => {
    const slot = normaliseSlot({
      show: null,
      viewports: [{
        __typename: 'RouteSlotViewport',
        sizes: ['mobile', ' '],
        minWidth: null,
        show: null,
        componentFqn: 'reactory.MobileBottomHeader@1.0.0',
        props: { maxItems: 4 },
      }],
    });
    expect(slot?.show).toBe(true);
    expect(slot?.viewports).toEqual([{
      sizes: ['mobile'],
      minWidth: null,
      maxWidth: null,
      show: null,
      componentFqn: 'reactory.MobileBottomHeader@1.0.0',
      props: { maxItems: 4 },
      propsMap: null,
    }]);
  });

  it('drops a viewport override that could never apply', () => {
    expect(normaliseSlot({ viewports: [{ sizes: [], componentFqn: 'x' }] })).toBeNull();
    expect(normaliseSlot({ viewports: [{ minWidth: 0, show: false }] })?.viewports).toHaveLength(1);
  });
});
