'use strict';

window.VEM = {
  me: null,

  async request(url, data) {
    const options = {
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'VEM',
      },
    };

    if (data !== undefined) {
      options.method = 'POST';
      options.headers['Content-Type'] = 'application/json';
      if (this.me) options.headers['X-CSRF-Token'] = this.me.csrf;
      options.body = JSON.stringify(data);
    }

    const r = await fetch(url, options);
    let value;
    try {
      value = await r.json();
    } catch {
      throw new Error('Server tidak memberikan respons yang valid.');
    }

    if (!r.ok) {
      if (r.status === 401 && this.me) location.href = '/';
      throw new Error(
        typeof value.detail === 'string'
          ? value.detail
          : 'Periksa kembali isian Anda.'
      );
    }

    return value;
  },

  async init() {
    this.me = await this.request('/api/me');
    return this.me;
  },

  async logout() {
    try {
      await this.request('/api/logout', {});
      location.href = '/';
    } catch (e) {
      alert(e.message);
    }
  },
};
