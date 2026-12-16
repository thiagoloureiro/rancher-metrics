import { defineComponent, type PropType } from 'vue';
import { loadApplicationUsage } from '../services/application-usage';
import { isConfigured, loadConnection, useConnection } from '../services/connection-settings';
import {
  applicationForWorkload,
  canonicalKind,
  type AppRow,
} from '../services/metrics';
import { clusterIdFrom, type DashboardStore } from '../services/rancher-context';

const WORKLOAD_KINDS = new Set(['Deployment', 'StatefulSet', 'DaemonSet']);

export default defineComponent({
  props: {
    resource: {
      type:    Object as PropType<Record<string, unknown>>,
      default: () => ({}),
    },
  },

  data() {
    return {
      rows:       [] as AppRow[],
      error:      '',
      loading:    false,
      refreshing: false,
    };
  },

  computed: {
    store(): DashboardStore {
      return (this as unknown as { $store: DashboardStore }).$store;
    },

    clusterId(): string {
      const route = (this as unknown as { $route?: { params?: { cluster?: unknown } } }).$route;

      return clusterIdFrom(route?.params?.cluster, this.store?.getters);
    },

    configured(): boolean {
      return isConfigured(useConnection(this.clusterId));
    },

    pending(): boolean {
      if (this.configured || !this.clusterId || !this.identity.kind) {
        return false;
      }

      const status = useConnection(this.clusterId).status;

      return status === 'idle' || status === 'loading';
    },

    settingsError(): string {
      if (this.configured) {
        return '';
      }

      return useConnection(this.clusterId).error;
    },

    minutes(): number {
      return useConnection(this.clusterId).minutes;
    },

    identity(): { namespace: string; kind: string; name: string } {
      const metadata = this.resource.metadata as { name?: string; namespace?: string } | undefined;
      const kind = canonicalKind(String(this.resource.kind || this.resource.type || ''));

      return {
        namespace: metadata?.namespace || '',
        kind:      WORKLOAD_KINDS.has(kind) ? kind : '',
        name:      metadata?.name || '',
      };
    },

    reloadKey(): string {
      const connection = useConnection(this.clusterId);
      const identity = this.identity;

      return [
        this.clusterId,
        connection.baseUrl,
        connection.clusterName,
        String(connection.minutes),
        connection.apiKey,
        identity.namespace,
        identity.kind,
        identity.name,
      ].join('\n');
    },

    application(): AppRow | undefined {
      const identity = this.identity;
      const connection = useConnection(this.clusterId);

      return applicationForWorkload(
        this.rows,
        identity.namespace,
        identity.kind,
        identity.name,
        connection.clusterName,
      );
    },

    settingsTo(): { name: string; params: { cluster: string } } {
      return {
        name:   'c-cluster-explorer-metrics-settings',
        params: { cluster: this.clusterId },
      };
    },
  },

  watch: {
    reloadKey: {
      immediate: true,
      handler() {
        this.load(false);
      },
    },
  },

  methods: {
    async load(refresh: boolean) {
      const clusterId = this.clusterId;
      const identity = this.identity;

      if (!clusterId || !identity.kind || !identity.name) {
        this.rows = [];
        this.error = '';
        this.loading = false;
        this.refreshing = false;

        return;
      }

      await loadConnection(clusterId, this.store?.dispatch?.bind(this.store));

      if (this.clusterId !== clusterId || this.identity.name !== identity.name) {
        return;
      }

      if (!this.configured) {
        this.rows = [];
        this.error = '';
        this.loading = false;
        this.refreshing = false;

        return;
      }

      this.error = '';
      this.refreshing = refresh && this.rows.length > 0;
      this.loading = this.rows.length === 0;

      try {
        const result = await loadApplicationUsage(
          clusterId,
          identity.namespace,
          this.store?.dispatch?.bind(this.store),
          refresh,
        );

        if (this.clusterId !== clusterId || this.identity.name !== identity.name) {
          return;
        }

        this.rows = result.rows;
        this.error = result.error;
      } finally {
        if (this.clusterId === clusterId) {
          this.loading = false;
          this.refreshing = false;
        }
      }
    },
  },
});
