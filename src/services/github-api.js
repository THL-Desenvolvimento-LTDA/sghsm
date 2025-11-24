import axios from 'axios'
import sodium from 'libsodium-wrappers'

class GitHubSecretsAPI {
  constructor() {
    this.baseURL = 'https://api.github.com'
    this.axios = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'Simple-GitHub-Secret-Manager'       
      }
    })

    // Add cache-busting query parameter to GET requests
    this.axios.interceptors.request.use((config) => {
      if (config.method === 'get' || config.method === 'GET') {
        const separator = config.url.includes('?') ? '&' : '?'
        config.url = `${config.url}${separator}_t=${Date.now()}`
      }
      return config
    })
  }

  setAuth(token) {
    // GitHub API accepts both 'token' and 'Bearer' formats
    // Try Bearer first (preferred for newer tokens), fallback to token
    if (token && token.startsWith('ghp_')) {
      // GitHub personal access tokens starting with ghp_ work with Bearer
      this.axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      // Legacy format or other token types
      this.axios.defaults.headers.common['Authorization'] = `token ${token}`
    }
  }

  async getSecrets(owner, repo) {
    try {
      const response = await this.axios.get(`/repos/${owner}/${repo}/actions/secrets`)
      return response.data.secrets || []
    } catch (error) {
      throw new Error(`Failed to fetch secrets: ${error.response?.data?.message || error.message}`)
    }
  }

  async getSecret(owner, repo, secretName) {
    try {
      const response = await this.axios.get(`/repos/${owner}/${repo}/actions/secrets/${secretName}`)
      return response.data
    } catch (error) {
      throw new Error(`Failed to fetch secret: ${error.response?.data?.message || error.message}`)
    }
  }

  async createSecret(owner, repo, secretName, encryptedValue, keyId) {
    try {
      const response = await this.axios.put(`/repos/${owner}/${repo}/actions/secrets/${secretName}`, {
        encrypted_value: encryptedValue,
        key_id: keyId
      })
      return response.data
    } catch (error) {
      throw new Error(`Failed to create secret: ${error.response?.data?.message || error.message}`)
    }
  }

  async updateSecret(owner, repo, secretName, encryptedValue, keyId) {
    try {
      const response = await this.axios.put(`/repos/${owner}/${repo}/actions/secrets/${secretName}`, {
        encrypted_value: encryptedValue,
        key_id: keyId
      })
      return response.data
    } catch (error) {
      throw new Error(`Failed to update secret: ${error.response?.data?.message || error.message}`)
    }
  }

  async deleteSecret(owner, repo, secretName) {
    try {
      const response = await this.axios.delete(`/repos/${owner}/${repo}/actions/secrets/${secretName}`)
      return response.data
    } catch (error) {
      throw new Error(`Failed to delete secret: ${error.response?.data?.message || error.message}`)
    }
  }

  async getPublicKey(owner, repo) {
    try {
      const response = await this.axios.get(`/repos/${owner}/${repo}/actions/secrets/public-key`)
      if (!response.data || !response.data.key || !response.data.key_id) {
        throw new Error('Invalid public key response from GitHub API')
      }
      return response.data
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message
      const statusCode = error.response?.status
      throw new Error(`Failed to fetch public key (${statusCode || 'unknown'}): ${errorMessage}`)
    }
  }

  async getEnvironments(owner, repo) {
    try {
      const response = await this.axios.get(`/repos/${owner}/${repo}/environments`)
      return response.data.environments || []
    } catch (error) {
      throw new Error(`Failed to fetch environments: ${error.response?.data?.message || error.message}`)
    }
  }

  async getEnvironmentSecrets(owner, repo, environmentName) {
    try {
      const response = await this.axios.get(`/repos/${owner}/${repo}/environments/${environmentName}/secrets`)
      return response.data.secrets || []
    } catch (error) {
      throw new Error(`Failed to fetch environment secrets: ${error.response?.data?.message || error.message}`)
    }
  }

  async getEnvironmentPublicKey(owner, repo, environmentName) {
    try {
      const response = await this.axios.get(`/repos/${owner}/${repo}/environments/${environmentName}/secrets/public-key`)
      if (!response.data || !response.data.key || !response.data.key_id) {
        throw new Error('Invalid environment public key response from GitHub API')
      }
      return response.data
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message
      const statusCode = error.response?.status
      throw new Error(`Failed to fetch environment public key (${statusCode || 'unknown'}): ${errorMessage}`)
    }
  }

  async createEnvironmentSecret(owner, repo, environmentName, secretName, encryptedValue, keyId) {
    try {
      const response = await this.axios.put(`/repos/${owner}/${repo}/environments/${environmentName}/secrets/${secretName}`, {
        encrypted_value: encryptedValue,
        key_id: keyId
      })
      return response.data
    } catch (error) {
      throw new Error(`Failed to create environment secret: ${error.response?.data?.message || error.message}`)
    }
  }

  async updateEnvironmentSecret(owner, repo, environmentName, secretName, encryptedValue, keyId) {
    try {
      const response = await this.axios.put(`/repos/${owner}/${repo}/environments/${environmentName}/secrets/${secretName}`, {
        encrypted_value: encryptedValue,
        key_id: keyId
      })
      return response.data
    } catch (error) {
      throw new Error(`Failed to update environment secret: ${error.response?.data?.message || error.message}`)
    }
  }

  async deleteEnvironmentSecret(owner, repo, environmentName, secretName) {
    try {
      const response = await this.axios.delete(`/repos/${owner}/${repo}/environments/${environmentName}/secrets/${secretName}`)
      return response.data
    } catch (error) {
      throw new Error(`Failed to delete environment secret: ${error.response?.data?.message || error.message}`)
    }
  }

  // Helper method to encrypt secret value using public key
  /**
   * Encrypt a secret value using GitHub's public key (base64).
   * @param {string} secretValue - The secret value to encrypt.
   * @param {string} publicKey - The base64-encoded public key from GitHub API.
   * @returns {Promise<string>} - The base64-encoded encrypted value.
   */
  async encryptSecretValue(secretValue, publicKey) {
    await sodium.ready
    const binkey = sodium.from_base64(publicKey, sodium.base64_variants.ORIGINAL)
    const binsec = sodium.from_string(secretValue)
    const encBytes = sodium.crypto_box_seal(binsec, binkey)
    return sodium.to_base64(encBytes, sodium.base64_variants.ORIGINAL)
  }
}

export default new GitHubSecretsAPI()
