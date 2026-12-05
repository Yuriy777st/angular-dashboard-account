import { convertToParamMap } from '@angular/router';
import { DEFAULT_VIEW, parseAccountsView, toAccountQuery, toAccountsParams } from './accounts-view';

describe('accounts view in query params', () => {
  it('reads a full view from the URL', () => {
    const view = parseAccountsView(
      convertToParamMap({
        search: ' namex ',
        status: 'Under review',
        appetite: 'High',
        sort: 'premium',
        order: 'desc',
        group: 'line',
        page: '3',
        size: '20',
      }),
    );

    expect(view).toEqual({
      search: 'namex',
      status: 'Under review',
      appetite: 'High',
      sort: 'premium',
      order: 'desc',
      group: 'line',
      page: 3,
      pageSize: 20,
    });
  });

  it('falls back to defaults for missing or invalid values', () => {
    const view = parseAccountsView(
      convertToParamMap({ status: 'Bogus', sort: 'password', page: '-2', size: '7' }),
    );

    expect(view).toEqual(DEFAULT_VIEW);
  });

  it('writes only non-default values; defaults remove their param', () => {
    expect(toAccountsParams({ search: '  ', status: 'Active', page: 1, pageSize: 20 })).toEqual({
      search: null,
      status: 'Active',
      page: null,
      size: 20,
    });
    expect(toAccountsParams({ sort: 'name', order: 'asc', group: null })).toEqual({
      sort: 'name',
      order: null,
      group: null,
    });
  });

  it('builds the API query without the client-side grouping', () => {
    expect(
      toAccountQuery({ ...DEFAULT_VIEW, search: 'tech', sort: 'lossRatio', group: 'status' }),
    ).toEqual({
      page: 1,
      pageSize: 10,
      search: 'tech',
      sort: 'lossRatio',
      order: 'asc',
      status: undefined,
      appetite: undefined,
    });
  });
});
