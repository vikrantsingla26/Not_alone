import React, { useState } from 'react';
import {
  COMMUNITY_DOMAINS,
  CommunityDomain,
} from '../../constants/communities.js';
import { api, ApiError } from '../../lib/api.js';
import { Modal } from '../../components/ui/Modal.js';
import { Input } from '../../components/ui/Input.js';
import { Select } from '../../components/ui/Select.js';
import { Textarea } from '../../components/ui/Textarea.js';
import { Button } from '../../components/ui/Button.js';
import { CommunityItem } from './types.js';

interface CreateCommunityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (community: CommunityItem) => void;
  onError?: (message: string) => void;
}

export const CreateCommunityModal: React.FC<CreateCommunityModalProps> = ({
  isOpen,
  onClose,
  onCreated,
  onError,
}) => {
  const [name, setName] = useState('');
  const [domain, setDomain] = useState<CommunityDomain>('Tech & Code');
  const [regularSpot, setRegularSpot] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setDomain('Tech & Code');
    setRegularSpot('');
    setDescription('');
    setFormError(null);
  };

  const handleClose = () => {
    if (!submitting) {
      reset();
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length < 3) {
      setFormError('Community name must be at least 3 characters.');
      return;
    }
    if (regularSpot.trim().length < 3) {
      setFormError('Regular meetup spot must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<CommunityItem>('/communities', {
        name: name.trim(),
        domain,
        regularSpot: regularSpot.trim(),
        description: description.trim(),
      });
      if (res.data) {
        onCreated(res.data);
      }
      reset();
      onClose();
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to create community.';
      setFormError(msg);
      onError?.(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create a Campus Community"
      description="Start a verified interest circle around a regular TIET campus spot."
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {formError}
          </div>
        )}

        <Input
          label="Community Name"
          placeholder="e.g. TIET Robotics & Hardware Guild"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          required
        />

        <Select
          label="Domain"
          value={domain}
          onChange={(e) => setDomain(e.target.value as CommunityDomain)}
          options={COMMUNITY_DOMAINS.map((d) => ({ value: d, label: d }))}
        />

        <Input
          label="Regular Campus Spot"
          placeholder="e.g. CSED Makerspace / OAT Lawn"
          value={regularSpot}
          onChange={(e) => setRegularSpot(e.target.value)}
          maxLength={100}
          required
        />

        <Textarea
          label="Description"
          placeholder="What brings members together and when do you usually meet?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={3}
          required
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={submitting}>
            Create Community
          </Button>
        </div>
      </form>
    </Modal>
  );
};
