import { Linking } from 'react-native';

import {
  httpsLink,
  isAllowedContactLink,
  openContactLink,
  telLink,
} from '@/features/support';

describe('telLink', () => {
  it.each([
    ['112', 'tel:112'],
    ['+234 800 123 4567', 'tel:+2348001234567'],
    ['(555) 010-0199', 'tel:5550100199'],
    ['0800.123.456', 'tel:0800123456'],
  ])('turns %s into %s', (input, expected) => {
    expect(telLink(input)).toBe(expected);
  });

  it.each([
    null,
    undefined,
    '',
    '1',
    'call us',
    '123;evil',
    '12#34',
    'tel:112',
  ])('gives no link for %p', (input) => {
    expect(telLink(input)).toBeNull();
  });
});

describe('httpsLink', () => {
  it('accepts https addresses', () => {
    expect(httpsLink(' https://example.org/help ')).toBe(
      'https://example.org/help',
    );
  });

  it.each([
    'http://example.org',
    'javascript:alert(1)',
    'intent://x',
    'sms:123',
    'example.org',
    'https://',
    null,
  ])('rejects %p', (input) => {
    expect(httpsLink(input)).toBeNull();
  });
});

describe('openContactLink', () => {
  afterEach(() => jest.restoreAllMocks());

  it('only allows tel: and https:', () => {
    expect(isAllowedContactLink('tel:112')).toBe(true);
    expect(isAllowedContactLink('https://example.org/')).toBe(true);
    expect(isAllowedContactLink('http://example.org/')).toBe(false);
    expect(isAllowedContactLink('javascript:alert(1)')).toBe(false);
  });

  it('never opens a link outside the allowed schemes', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    expect(await openContactLink('http://example.org/')).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });

  it('reports whether the phone accepted the request', async () => {
    jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(true);
    expect(await openContactLink('tel:112')).toBe(true);
    jest.spyOn(Linking, 'openURL').mockRejectedValueOnce(new Error('no app'));
    expect(await openContactLink('tel:112')).toBe(false);
  });
});
